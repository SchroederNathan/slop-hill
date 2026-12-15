//! Fixed-step exploration. All distances are in metres, Y is up and north is -Z.
use exact_game_3d::{Lamp, Spot, Sun};
use exact_game_collide::{self as collide, Collider, Filter, Heightfield, Ray, Shape, Source};
use exact_game_core::math::{self, Pose, Quat, Vec3};
use exact_game_core::*;
use exact_game_physics_kinematic::{self as kinematic, Character};
use exact_game_spatial::Grid;

mod bounce;
mod conveyor;
mod encounter;
pub mod host;
mod photograph;
mod radio;
mod recorder;
mod shift;
mod survivor;
#[cfg(test)]
mod tests;
mod wheel;

const RADIUS: f32 = 0.29;
const HEIGHT: f32 = 1.76;
const SKIN: f32 = 0.008;
const CENTRE: f32 = HEIGHT / 2. + SKIN;
const GRAVITY: f32 = 15.;
const HOME: Vec3 = Vec3::new(4.18, 0., 85.9);

#[derive(Clone, Copy, Debug, PartialEq, Data)]
pub struct Block {
    centre: Vec3,
    half: Vec3,
    rotation: Quat,
    // Diffuse linear reflectance for sampling indirect light.
    albedo: Vec3,
}

#[derive(Clone, Copy, Debug, PartialEq, Data)]
pub struct Signal {
    number: u8,
    point: Vec3,
    requires: u64,
    frequency: i32,
}

/// A shared height grid. The exact diagonal is also used by the renderer,
/// including when sampling foliage and paths at fractional coordinates.
#[derive(Clone, Default, Data)]
struct Ground {
    corner: Vec3,
    width: i32,
    depth: i32,
    spacing: f32,
    #[data(owned)]
    samples: Vec<f32>,
}

impl Ground {
    fn source(&self, owner: Entity) -> impl Source + '_ {
        Heightfield::new(
            owner,
            1,
            self.corner,
            self.spacing.max(0.01),
            [0, 0],
            [self.width, self.depth],
            |[x, z]| self.samples[(z * (self.width + 1) + x) as usize],
        )
    }
}

#[derive(Clone, Default, Data)]
pub struct District {
    #[data(owned)]
    haunts: Vec<encounter::Haunt>,
    #[data(owned)]
    shelters: Vec<encounter::Shelter>,
    survival: bool,
    initial_health: f32,
    mercy: u32,
    ground: Ground,
    #[data(owned)]
    blocks: Vec<Block>,
    wheel: wheel::Wheel,
    line: conveyor::Line,
    circuit: f32,
    #[data(owned)]
    signals: Vec<Signal>,
    #[data(owned)]
    tripods: Vec<photograph::Tripod>,
    origin: Vec3,
    yaw: f32,
    pitch: f32,
    progress: u64,
}

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Controls {
    right: f32,
    forward: f32,
    turn: f32,
    tilt: f32,
    buttons: u32,
    dial: i32,
}

#[derive(Clone, Copy, PartialEq, Data)]
struct Surface(Vec3);

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
struct Walker {
    vital: survivor::Vital,
    landscape: Entity,
    yaw: f32,
    pitch: f32,
    velocity: Vec3,
    grounded: bool,
    stride: f32,
    speed: f32,
    breath: f32,
    impact: f32,
    crouch: f32,
    lamp: bool,
    progress: u64,
    focus: i32,
    event: i32,
    sequence: u32,
    radio: radio::Radio,
    panel: shift::Panel,
    recorder: recorder::Recorder,
    ride: wheel::Ride,
    line: conveyor::Line,
    horn_delay: u32,
    bob: f32,
    glow: [bounce::Sample; bounce::COUNT],
}

#[derive(Clone, Copy, PartialEq)]
struct ViewState {
    position: Vec3,
    state: Walker,
}

components! {
    saved: [Walker, Surface],
    looks: [ViewState],
}

struct Streets;
impl Grid for Streets {
    const CELL: f32 = 4.;
    const COARSE: u32 = 16;
}
impl kinematic::Limits for Streets {
    const PAIRS: usize = 1;
}

pub struct BellBelow;

fn flashlight() -> Spot {
    Spot::new([1., 0.937, 0.815], 64400., 32., 0.135, 0.44)
}

fn camera_rotation(s: &Walker) -> Quat {
    Quat::from_axis_angle(Vec3::Y, s.yaw) * Quat::from_axis_angle(Vec3::X, s.pitch)
}

fn eyes(position: Vec3, s: &Walker) -> Vec3 {
    position + Vec3::Y * (0.732 - 0.59 * s.crouch + s.bob)
}

impl Game for BellBelow {
    type Args = District;

    fn registration() -> Registration {
        let reg = Registration::new()
            .hz(60)
            .list(list())
            .list(encounter::list())
            .list(exact_game_3d::list())
            .list(exact_game_3d::lamp_list());
        kinematic::register::<Streets>(collide::register::<Streets>(reg))
    }

    fn setup(w: &mut World, args: &District) {
        for b in &args.blocks {
            let pose = Pose {
                translation: b.centre,
                rotation: b.rotation,
                ..Pose::IDENTITY
            };
            w.spawn((
                Transform(pose),
                Collider::new(Shape::Box { half: b.half }),
                Surface(b.albedo),
            ));
        }
        let landscape = w.spawn((
            Transform(Pose::IDENTITY),
            Surface(Vec3::new(0.12, 0.104, 0.069)),
        ));
        encounter::populate(w, args);
        let mut character = Character::new(RADIUS, HEIGHT);
        character.skin = SKIN;
        character.step = 0.285;
        character.snap = 0.34;
        w.spawn((
            Transform(Pose {
                translation: args.origin + Vec3::Y * CENTRE,
                ..Pose::IDENTITY
            }),
            character,
            Walker {
                vital: survivor::Vital::new(args.initial_health, args.mercy),
                landscape,
                yaw: args.yaw,
                pitch: args.pitch,
                grounded: true,
                progress: args.progress,
                line: args.line,
                focus: -1,
                event: -1,
                ..Walker::default()
            },
        ));
    }

    fn tick(w: &mut World, input: &Input, args: &District) {
        let cmd = input
            .messages()
            .iter()
            .find(|m| m.topic == "drive")
            .and_then(|m| m.value::<Controls>().ok())
            .unwrap_or_default();
        let e = w.query::<&Walker>().iter().next().unwrap().0;
        let mut s = *w.require::<Walker>(e);
        let mut motion = if s.radio.active == 0 && s.recorder.mode == 0 && s.panel.id == 0 {
            cmd
        } else {
            Controls::default()
        };
        if args.survival {
            let riding =
                s.ride.tick > 0 || s.radio.active > 0 || s.recorder.mode > 0 || s.panel.id > 0;
            if riding {
                motion.buttons |= survivor::QUIET;
            }
            let base = w.require::<Transform>(e).0.translation - Vec3::Y * CENTRE;
            let secure = encounter::refuge(base, &args.shelters, s.progress);
            s.vital
                .prepare(&mut motion, s.speed, s.grounded, riding || secure);
        }
        s.yaw += motion.turn;
        s.pitch = (s.pitch + motion.tilt).clamp(-1.54, 1.54);
        if motion.buttons & 8 != 0 {
            s.lamp = !s.lamp;
        }
        let rotation = camera_rotation(&s);
        let field = args.ground.source(s.landscape);
        let sources: &[&dyn Source] = if args.ground.samples.is_empty() {
            &[]
        } else {
            &[&field]
        };
        let mut position = if s.ride.tick != 0 {
            wheel::advance(w, e, &mut s, args.wheel, motion)
        } else {
            let at = walk(w, e, &mut s, motion, sources);
            let forward = rotation.rotate(-Vec3::Z);
            s.focus = focus(w, eyes(at, &s), forward, &args.signals, sources, s.progress);
            let sequence = s.sequence;
            let eye = eyes(at, &s);
            if !args.survival || s.vital.health > 0. {
                radio::operate(&mut s, cmd, args, eye);
            }
            if sequence != s.sequence && s.event == 21 && args.wheel.radius > 0. {
                s.ride = wheel::Ride::board(at);
            }
            at
        };
        if args.survival {
            encounter::step(w, &mut s, e, args, input, sources);
            position = w.require::<Transform>(e).0.translation;
        }
        s.panel.conveyor(&mut s.line, w.dt(), args.circuit);
        let eye = eyes(position, &s);
        if s.lamp {
            s.glow = bounce::sample(w, flashlight(), eye, rotation, sources);
        } else {
            s.glow = Default::default();
        }
        *w.require_mut::<Walker>(e) = s;
    }

    fn present(w: &Read, out: &mut Present, _: &Settings) {
        encounter::present(w, out);
        out.global(|out| {
            out.instance("dusk").look(
                Sun::new(Vec3::new(0.17, -0.429, -0.805).normalize_or_zero(), 42000.)
                    .colour([1., 0.748, 0.496])
                    .shadows(true),
            );
            out.instance("brazier")
                .look(Lamp::new([1., 0.256, 0.046], 29700., 9.6));
        });
        out.each::<Walker>(w, |e, s, o| {
            let position = w.get::<Transform>(e).unwrap().0.translation;
            o.look(ViewState {
                position,
                state: *s,
            });
            if s.lamp {
                o.look(flashlight());
            }
        });
    }
}

fn walk(w: &mut World, e: Entity, s: &mut Walker, cmd: Controls, sources: &[&dyn Source]) -> Vec3 {
    let dt = w.dt();
    let duck = cmd.buttons & 16 != 0;
    s.crouch += (f32::from(duck) - s.crouch) * 0.165;
    let run = cmd.buttons & 1 != 0 && !duck;
    let speed = if run {
        5.65
    } else if duck {
        1.54
    } else {
        2.76
    };
    let direction = Vec3::new(cmd.right, 0., -cmd.forward);
    let desired = Quat::from_axis_angle(Vec3::Y, s.yaw).rotate(direction)
        * (speed * s.vital.pace / direction.length().max(1.));
    let mut flat = Vec3::new(s.velocity.x, 0., s.velocity.z);
    let rate = if !s.grounded {
        7.
    } else if desired == Vec3::ZERO {
        28.
    } else {
        18.
    };
    let diff = desired - flat;
    flat += diff * ((rate * dt) / diff.length().max(rate * dt));
    let hop = s.grounded && cmd.buttons & 2 != 0;
    let mut dy = if hop { 4.28 } else { s.velocity.y };
    let y = if !s.grounded || hop {
        (dy - 0.5 * GRAVITY * dt) * dt
    } else {
        0.
    };
    let forward = Quat::from_axis_angle(Vec3::Y, s.yaw).rotate(-Vec3::Z);
    let mut stride = s.vital.lunge(cmd.forward, s.grounded && !hop);
    if stride > 0. {
        // Voluntary movement can still step off a pier. The automatic part
        // of a swing should never carry a stationary player over that lip.
        let feet = w.require::<Transform>(e).0.translation - Vec3::Y * CENTRE;
        let support = collide::among(w, sources).raycast(&Ray {
            origin: feet + forward * (RADIUS + dt * stride) + Vec3::Y * 0.29,
            direction: -Vec3::Y,
            max: 0.64,
            filter: Filter::ALL,
        });
        if support.is_none() {
            stride = 0.;
        }
    }
    let step = s.vital.push + forward * stride;
    let moved = kinematic::walk_among(w, e, (flat + step) * dt + Vec3::Y * y, sources);
    s.grounded = moved.grounded && dy <= 0.;
    s.impact *= 0.81;
    if s.grounded && dy < -2.5 {
        s.impact = (-dy * 0.1).min(1.);
    }
    if !s.grounded && dy > 0. && moved.moved.y + 0.0001 < y {
        dy = 0.;
    }
    s.velocity = flat + Vec3::Y * if s.grounded { 0. } else { dy - GRAVITY * dt };
    let xz = Vec3::new(moved.moved.x, 0., moved.moved.z).length();
    let pace = if s.grounded { xz / dt } else { 0. };
    s.speed += (pace - s.speed) * 0.21;
    s.breath += ((pace / 5.65).min(1.) - s.breath) * 0.009;
    if s.grounded {
        s.stride += xz / (0.70 + 0.074 * pace);
    }
    // Smooth the eye across stair treads while retaining the physical capsule.
    s.bob = if s.grounded {
        (s.bob - moved.moved.y).clamp(-0.28, 0.28) * 0.775
    } else {
        s.bob * 0.8
    };
    let mut p = w.require::<Transform>(e).0.translation;
    if p.y < -7. || !p.y.is_finite() {
        p = HOME + Vec3::Y * CENTRE;
        w.require_mut::<Transform>(e).0.translation = p;
        s.velocity = Vec3::ZERO;
    }
    p
}

fn focus(
    w: &mut World,
    eye: Vec3,
    dir: Vec3,
    signals: &[Signal],
    sources: &[&dyn Source],
    progress: u64,
) -> i32 {
    let mut best = -1;
    let mut score = -1.;
    for item in signals {
        // The wind-up boat leaves the booth when Kit takes it.
        if item.number == 17 && progress & (1 << 17) != 0 {
            continue;
        }
        let delta = item.point - eye;
        let d = delta.length();
        if d > 2.85 {
            continue;
        }
        let align = dir.dot(delta.normalize_or_zero());
        if align < (0.41 * d - 0.04).clamp(0.1, 0.88) || align <= score {
            continue;
        }
        if d > 0.28
            && collide::among(w, sources)
                .raycast(&Ray {
                    origin: eye,
                    direction: delta,
                    max: d - 0.26,
                    filter: Filter::ALL,
                })
                .is_some()
        {
            continue;
        }
        best = i32::from(item.number);
        score = align;
    }
    best
}
