//! The drowned. Their feet move through the same Exact colliders,
//! steps, grades and terrain source as the operator. Route suggestions
//! are inert input until a creature actually chooses to follow one.
use super::*;
use exact_game_steer::{self as steer, Limits, Plane};
use std::f32::consts::PI;
use survivor::{flat, toward};

pub const MAX: usize = 64;
pub const CLERK: u32 = 0;
pub const CREEL: u32 = 1;
pub const TOLLER: u32 = 2;
const FALL: u32 = 61;
const RISE: u32 = 112;

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Haunt {
    pub kind: u32,
    pub foot: Vec3,
    pub end: Vec3,
    pub yaw: f32,
    pub scale: f32,
    pub requires: u64,
    pub ban: u64,
}

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Shelter {
    pub point: Vec3,
    pub radius: f32,
    pub requires: u64,
}

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Guide {
    pub id: u32,
    pub point: Vec3,
}

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Visitor {
    pub id: u32,
    pub kind: u32,
    pub scale: f32,
    pub enabled: bool,
    pub awake: bool,
    pub yaw: f32,
    pub gaze: f32,
    pub pitch: f32,
    pub attention: f32,
    pub memory: u32,
    pub last: Vec3,
    pub destination: Vec3,
    pub waypoint: Vec3,
    pub route: u32,
    pub still: f32,
    pub chill: u32,
    pub returning: bool,
    pub dwell: u32,
    pub notice: u32,
    pub strike: u32,
    pub hand: f32,
    pub serial: u32,
    pub cry: u32,
    pub wait: u32,
    pub resistance: f32,
    pub daze: u32,
    pub hurt: u32,
    pub side: f32,
    pub down: u32,
    pub force: Vec3,
    pub velocity: Vec3,
    pub fall: f32,
    pub blind: bool,
    pub stuck: u32,
    pub seen: bool,
    pub heard: bool,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Figure {
    pub state: Visitor,
    pub foot: Vec3,
}

components! {
    saved: [Visitor],
    looks: [Figure],
}

pub fn refuge(pos: Vec3, shelters: &[Shelter], progress: u64) -> bool {
    shelters.iter().any(|s| {
        let d = pos - s.point;
        progress & s.requires == s.requires
            && d.y.abs() < 2.18
            && flat(d).length_squared() < s.radius * s.radius
    })
}

fn between(w: &mut World, from: Vec3, to: Vec3, sources: &[&dyn Source]) -> bool {
    let d = to - from;
    let limit = d.length() - 0.028;
    limit < 0.001
        || collide::among(w, sources)
            .raycast(&Ray {
                origin: from,
                direction: d,
                max: limit,
                filter: Filter::ALL,
            })
            .is_none()
}

fn masked(h: &Haunt, progress: u64) -> bool {
    progress & h.requires != h.requires || h.ban != 0 && progress & h.ban == h.ban
}

impl Visitor {
    pub fn pick(&self, clerk: f32, creel: f32, toller: f32) -> f32 {
        match self.kind {
            CLERK => clerk,
            CREEL => creel,
            _ => toller,
        }
    }
    fn center(&self) -> f32 {
        self.pick(0.945, 0.51, 1.041) * self.scale + SKIN
    }
    fn radius(&self) -> f32 {
        self.pick(0.281, 0.396, 0.326) * self.scale
    }
    fn profile(&self) -> f32 {
        self.pick(1.622, 0.648, 1.842) * self.scale
    }
    fn power(&self) -> f32 {
        self.pick(30., 23., 45.)
    }
    pub fn beats(&self) -> u32 {
        self.pick(107., 91., 141.) as u32
    }
    fn touch(&self) -> u32 {
        (self.beats() * 617 + 500) / 1000
    }
    fn reach(&self) -> f32 {
        self.pick(1.53, 1.32, 1.72) * self.scale
    }
    fn face(&self) -> Vec3 {
        let (s, c) = math::sin_cos(self.yaw);
        Vec3::new(s, 0., c)
    }
    fn limit(&self) -> f32 {
        self.pick(2.29, 1.71, 3.65)
    }
    pub fn sink(&self) -> f32 {
        if self.down == 0 {
            return 0.;
        }
        let elapsed = self.total_down() - self.down;
        (elapsed as f32 / FALL as f32)
            .min(self.down as f32 / RISE as f32)
            .min(1.)
    }
    fn total_down(&self) -> u32 {
        self.pick(1440., 990., 1750.) as u32
    }
    fn mark(&mut self, anim: u32) {
        self.notice = anim;
        self.serial += 1;
    }
    fn hurt(&mut self, from: Vec3, side: f32, value: f32, parry: bool) -> bool {
        self.side = side;
        self.hurt = 1;
        self.chill = 0;
        self.still = 0.;
        self.resistance -= value;
        self.force = flat(from).normalize_or_zero() * (0.431 + value * 1.03);
        self.attention = 1.;
        if self.resistance <= 0. {
            self.strike = 0;
            self.down = self.total_down();
            self.daze = 0;
            self.velocity = Vec3::ZERO;
            self.mark(5);
            return true;
        }
        let committed =
            self.strike != 0 && self.strike + 11 >= self.touch() && self.strike < self.touch() + 5;
        if parry || !committed || value > 1.27 {
            self.strike = 0;
            self.daze = if parry {
                94
            } else if value > 1.27 {
                56
            } else {
                27
            };
            self.wait = self.daze + 22;
        }
        self.mark(4);
        false
    }
}

pub fn populate(w: &mut World, args: &District) {
    assert!(args.haunts.len() <= MAX);
    for (index, h) in args.haunts.iter().enumerate() {
        assert!(h.kind <= TOLLER && (0.7..=1.32).contains(&h.scale));
        let mut a = Visitor {
            id: index as u32 + 1,
            kind: h.kind,
            scale: h.scale,
            yaw: h.yaw,
            hand: if index % 2 == 0 { -1. } else { 1. },
            last: h.foot,
            destination: h.end,
            enabled: !masked(h, args.progress),
            side: 1.,
            dwell: (index as u32 * 67) % 198,
            ..Visitor::default()
        };
        a.resistance = a.limit();
        let mut c = Character::new(a.radius(), 2. * (a.center() - SKIN));
        c.skin = SKIN;
        c.step = 0.28;
        c.snap = 0.326;
        w.spawn((
            Transform(Pose {
                translation: h.foot + Vec3::Y * a.center(),
                ..Pose::IDENTITY
            }),
            c,
            a,
        ));
    }
}

pub fn present(w: &Read, out: &mut Present) {
    out.each::<Visitor>(w, |e, a, o| {
        let foot = w.get::<Transform>(e).unwrap().0.translation - Vec3::Y * a.center();
        o.look(Figure { state: *a, foot });
    });
}

#[derive(Clone, Copy)]
struct Observer {
    feet: Vec3,
    eye: Vec3,
    aim: Vec3,
    speed: f32,
    travel: Vec3,
    lamp: bool,
    crouch: f32,
    loud: bool,
    concealed: bool,
    disabled: bool,
    soft: bool,
    severe: bool,
    tick: u32,
    progress: u64,
}

fn sense(w: &mut World, a: &mut Visitor, pos: Vec3, me: &Observer, sources: &[&dyn Source]) {
    let head = pos + Vec3::Y * a.profile();
    let to_eye = me.eye - head;
    let d = to_eye.length();
    let dir = to_eye.normalize_or_zero();
    let front = flat(dir).normalize_or_zero().dot(a.face());
    let cone = -me.aim.dot(dir);
    let towards_body = (head - Vec3::Y * 0.24 - me.eye).normalize_or_zero();
    let lit = me.lamp && d < 16. && cone.max(towards_body.dot(me.aim)) > 0.955;
    // The Clerk watches. The Toller can hear a sprint across a block.
    // A Creel shuts all six feet on the ground when the beam finds it.
    let hearing = if me.loud {
        18.
    } else if me.speed > 3.72 {
        15.4
    } else if me.speed > 1.73 {
        5.6
    } else if me.speed > 0.18 {
        1.91
    } else {
        0.
    };
    let dark = a.pick(10.67, 8.633, 6.12) * (1. - 0.465 * me.crouch);
    let sight = if lit {
        18.
    } else if me.lamp {
        dark + 2.15
    } else {
        dark
    };
    let hear = hearing * a.pick(0.913, 1.064, 1.762);
    let near = d < 2.06;
    let maybe = near
        || d < sight && (front > a.pick(-0.162, -0.3, 0.13) || lit)
        || d < 14. && a.memory > 0 && front > 0.299;
    let hidden = me.concealed || me.disabled;
    let clear = !hidden
        && (maybe || d < hear || lit || d < a.reach() + 0.81)
        && between(w, head, me.eye, sources);
    a.seen = maybe && clear;
    a.heard =
        !hidden && d < hear * (if clear { 1. } else { 0.443 }) && (pos.y - me.feet.y).abs() < 5.32;
    a.blind = !clear;
    if lit && clear && a.kind == CREEL {
        a.chill = 25;
    } else {
        a.chill = a.chill.saturating_sub(1);
    }
    a.still = toward(
        a.still,
        f32::from(a.chill > 0),
        if a.chill > 0 { 0.127 } else { 0.037 },
    );
    if (a.seen || a.heard) && a.down == 0 {
        if a.memory == 0 {
            a.cry = 1;
            a.wait = a.wait.max(44);
            a.mark(1);
            a.route = 0;
        }
        a.last = me.feet;
        a.memory = if a.seen { 523 } else { 281 };
    } else {
        a.memory = a.memory.saturating_sub(if hidden { 4 } else { 1 });
    }
    let aware = a.memory > 0 && a.down == 0 && !me.disabled;
    let looking = if aware {
        a.last + Vec3::Y * 1.42 - head
    } else {
        Vec3::ZERO
    };
    let right = Vec3::new(a.face().z, 0., -a.face().x);
    let gaze = if aware {
        math::atan2(looking.dot(right), looking.dot(a.face())).clamp(-1.29, 1.29)
    } else {
        0.
    };
    let pitch = if aware {
        -math::atan2(looking.y, flat(looking).length().max(0.11)).clamp(-0.69, 0.69)
    } else {
        0.
    };
    a.gaze = toward(a.gaze, gaze, 0.037);
    a.pitch = toward(a.pitch, pitch, 0.027);
    a.attention = toward(
        a.attention,
        f32::from(aware),
        if aware { 0.024 } else { 0.008 },
    );
}

struct Turn<'a, 'b> {
    me: Observer,
    ground: &'a [&'b dyn Source],
    walk: &'a District,
    crowd: Vec<(Entity, Visitor, Vec3)>,
}

impl Turn<'_, '_> {
    fn clock(&self, a: &mut Visitor) {
        a.wait = a.wait.saturating_sub(1);
        a.route = a.route.saturating_sub(1);
        a.daze = a.daze.saturating_sub(1);
        if a.hurt > 0 {
            a.hurt = if a.hurt < 43 { a.hurt + 1 } else { 0 };
        }
        if a.cry > 0 {
            a.cry = if a.cry < 94 { a.cry + 1 } else { 0 };
        }
        if a.down > 0 {
            a.down -= 1;
            if a.down == RISE {
                a.mark(6);
            }
            if a.down == 0 {
                a.resistance = a.limit();
                a.wait = 76;
                a.mark(7);
            }
        }
    }

    // A long wind-up can catch a hurried player coming straight through
    // the aisle. This only chooses when to start the animation. Contact
    // still has to cross the real body a full beat later. Change direction
    // or stop short and the reach ends in empty air.
    fn arriving(&self, a: &Visitor, relative: Vec3) -> bool {
        if self.me.soft || a.attention < 0.54 || self.me.speed < 1.67 {
            return false;
        }
        let inward = -self.me.travel.dot(relative.normalize_or_zero());
        if inward < 1.42 {
            return false;
        }
        let delay = a.touch() as f32 / 60.;
        let next = relative + self.me.travel * delay;
        let along = next.dot(a.face());
        let across = (next - a.face() * along).length();
        along >= 0.31 && along <= a.reach() * 0.91 && across < a.pick(0.83, 0.737, 1.06)
    }

    fn attack(&self, w: &mut World, a: &mut Visitor, foot: Vec3, s: &mut Walker) {
        let towards = flat(self.me.feet - foot);
        let d = towards.length();
        let dir = towards.normalize_or_zero();
        let dot = a.face().dot(dir);
        let y = foot.y + a.pick(1.406, 1.068, 1.391) * a.scale;
        let vertical = y > self.me.feet.y + 0.22 && y < self.me.eye.y + 0.278;
        if a.strike == 0 {
            if a.wait == 0
                && a.daze == 0
                && a.down == 0
                && a.chill == 0
                && a.seen
                && (d < a.reach() + 0.04 || self.arriving(a, towards))
                && dot > 0.866
                && vertical
            {
                a.hand = -a.hand;
                a.strike = 1;
                a.mark(2);
            }
            return;
        }
        if a.chill > 0 && a.strike < a.touch() {
            // When the light catches a Creel, the bite cannot continue
            // under the beam. On release it must gather itself again.
            a.strike = a.strike.saturating_sub(2);
            a.wait = 34;
            return;
        }
        a.strike += 1;
        if a.strike == a.touch() {
            let across = (1. - dot * dot).max(0.).sqrt() * d;
            let target = Vec3::new(self.me.feet.x, y, self.me.feet.z);
            let origin = Vec3::new(foot.x, y, foot.z);
            let touch = vertical
                && dot > 0.682
                && d < a.reach() + 0.193
                && across < a.pick(0.546, 0.486, 0.721);
            let impact = if touch && !self.me.disabled && between(w, origin, target, self.ground) {
                s.vital.receiving(-dir, s.yaw, a.power())
            } else {
                0
            };
            if impact == 1 {
                a.hurt(dir * -1., -a.hand, 0.697, true);
            } else {
                a.mark(if impact > 0 { 8 } else { 3 });
            }
        } else if a.strike > a.beats() {
            a.strike = 0;
            a.wait = if self.me.severe {
                43
            } else if self.me.soft {
                119
            } else {
                76
            };
        }
    }

    fn steer(&self, a: &mut Visitor, pos: Vec3, h: &Haunt) -> Vec3 {
        let alarm = a.memory > 0;
        let distance = flat(pos - self.me.feet).length();
        let standing = a.down > 0 || a.daze > 0 || a.chill > 0 || self.me.disabled;
        let mut goal = if alarm {
            a.last
        } else if a.returning {
            h.foot
        } else {
            h.end
        };
        // Look slightly ahead of a moving target on open ground, then
        // let momentum carry the turn. Never extrapolate through a corner.
        if a.seen && alarm && !self.me.soft && a.strike == 0 {
            let lead = (distance * 0.176).clamp(0.09, 0.852);
            let run = self.me.travel * lead;
            goal += run * (3.4 / run.length().max(3.4));
        }
        let there = flat(goal - pos).length() < 0.432 && (goal.y - pos.y).abs() < 0.83;
        if !alarm && there {
            if a.dwell > 0 {
                a.dwell -= 1;
            } else {
                a.dwell = 107 + (a.id * 151) % 367;
                a.returning = !a.returning;
                a.route = 0;
            }
        }
        if self.me.concealed && distance < 5. && a.memory == 0 {
            goal = h.foot;
        }
        if (a.destination - goal).length_squared() > 5.7 {
            a.route = 0;
        }
        a.destination = goal;
        let direct = alarm && a.seen && distance < 6.63;
        if !direct && a.route > 0 && flat(a.waypoint - pos).length() > 0.15 {
            goal = a.waypoint;
        }
        let chase = a.pick(1.038, 1.217, 0.814);
        let alert = if self.me.severe {
            1.239
        } else if self.me.soft {
            0.841
        } else {
            1.
        };
        let t = self.me.tick as f32 / 60. + a.id as f32 * 1.739;
        let wave = math::sin(t * a.pick(4.83, 5.73, 2.431));
        let motion = if alarm {
            chase * alert
        } else {
            a.pick(0.329, 0.396, 0.255)
        };
        let speed = motion * (0.937 + 0.122 * wave + 0.063 * math::sin(t * 1.883));
        let rate = a.pick(1.497, 1.561, 1.06) * if alarm { 1.23 } else { 0.648 };
        let idle = there && !alarm;
        let stopped = standing || idle || a.strike != 0 || a.seen && distance < a.reach() - 0.163;
        let freeze = standing || idle || a.strike > a.beats() * 7 / 20;
        let look = if direct && a.strike != 0 {
            self.me.feet
        } else {
            goal
        };
        let transform = Pose {
            translation: pos,
            rotation: Quat::from_axis_angle(Vec3::Y, a.yaw + PI),
            ..Pose::IDENTITY
        };
        let seek = steer::arrive(
            transform,
            look,
            0.36,
            0.032,
            Limits::new(speed, rate, 60).in_plane(Plane::Xz),
        );
        if !freeze {
            let v = seek.facing.rotate(-Vec3::Z);
            a.yaw = math::atan2(v.x, v.z);
        }
        let nose = flat(look - pos).normalize_or_zero();
        let aligned = ((nose.dot(a.face()) - 0.16) * 1.44).clamp(0., 1.);
        let target = if stopped {
            Vec3::ZERO
        } else {
            seek.velocity * aligned
        };
        a.velocity += (target - a.velocity) * if stopped { 0.291 } else { 0.106 };
        if standing {
            a.velocity = Vec3::ZERO;
        }
        let mut extra = Vec3::ZERO;
        if a.down == 0 && a.chill == 0 {
            for (_, other, here) in &self.crowd {
                if other.id == a.id || other.down != 0 || (here.y - pos.y).abs() > 1.13 {
                    continue;
                }
                let apart = flat(pos - *here);
                let d = apart.length();
                let needed = a.radius() + other.radius() + 0.283;
                if d < needed {
                    extra += apart.normalize_or_zero() * (needed - d) * 2.1;
                }
            }
            let gap = a.radius() + RADIUS + if a.kind == CREEL { 0.186 } else { 0.067 };
            if distance < gap && (pos.y - self.me.feet.y).abs() < 1.52 && !a.blind {
                extra += flat(pos - self.me.feet).normalize_or_zero() * (gap - distance) * 5.43;
            }
            if a.strike > 0 {
                let phase = a.strike as f32 / a.beats() as f32;
                let slide = ((phase - 0.403) * PI / 0.204).clamp(0., PI);
                extra += a.face() * math::sin(slide) * 0.269;
            }
        }
        let mut velocity = a.velocity + extra + a.force;
        if a.down != 0 && a.sink() >= 1. {
            velocity = Vec3::ZERO;
        }
        a.force *= 0.863;
        let length = velocity.length();
        if length > 3.16 {
            velocity *= 3.16 / length;
        }
        velocity
    }

    fn advance(&self, w: &mut World, e: Entity, a: &mut Visitor, pos: Vec3, mut velocity: Vec3) {
        let p = pos + velocity * (1. / 60.);
        if refuge(p, &self.walk.shelters, self.me.progress)
            && !refuge(pos, &self.walk.shelters, self.me.progress)
        {
            velocity = Vec3::ZERO;
            a.memory = 0;
            a.route = 0;
            a.returning = true;
        }
        if velocity.length_squared() < 0.000001 && a.fall == 0. {
            return;
        }
        let change = velocity / 60. - Vec3::Y * (a.fall / 60.);
        let step = kinematic::walk_among(w, e, change, self.ground);
        if step.grounded {
            a.fall = 0.;
        } else {
            a.fall = (a.fall + GRAVITY / 60.).min(17.);
        }
        if a.velocity.length_squared() > 0.009 && flat(step.moved).length_squared() < 0.0000011 {
            a.stuck = (a.stuck + 1).min(500);
            if a.stuck > 173 && a.memory == 0 {
                a.stuck = 0;
                a.returning = !a.returning;
            }
        } else {
            a.stuck = 0;
        }
        if pos.y + step.moved.y < -5.8 {
            let h = &self.walk.haunts[a.id as usize - 1];
            w.require_mut::<Transform>(e).0.translation = h.foot + Vec3::Y * a.center();
            a.fall = 0.;
            a.memory = 0;
            a.route = 0;
            a.wait = 127;
        }
    }
}

// Sample a short swept volume at the knuckles. The front of the body
// is different on all three skins, and moves out during a reach.
fn targets(a: &Visitor, pos: Vec3) -> [(Vec3, f32); 3] {
    let s = a.scale;
    let u = a.strike as f32 / a.beats() as f32;
    let p = ((u - 0.385) * PI / 0.438).clamp(0., PI);
    let shift = math::sin(p);
    let front = a.face();
    let mut spheres = match a.kind {
        CLERK => [
            (1.91, 0.143 + shift * 0.139, 0.178),
            (1.537, 0.066 + shift * 0.122, 0.307),
            (1.114, 0., 0.239),
        ],
        CREEL => [
            (0.527, 0.556 + shift * 0.479, 0.273),
            (0.769, 0.138 + shift * 0.323, 0.426),
            (0.943, -0.22, 0.337),
        ],
        _ => [
            (2.19, 0.043 + shift * 0.183, 0.415),
            (1.737, 0.123 + shift * 0.149, 0.387),
            (1.238, 0.098, 0.349),
        ],
    };
    for q in &mut spheres {
        q.0 *= 1. - 0.65 * a.sink();
    }
    spheres.map(|(height, z, r)| (pos + (Vec3::Y * height + front * z) * s, r * s))
}

// A target has to be in front, within one step and visible from the eyes.
// Keep the player's yaw. A bent elbow can follow a low shape without moving
// the camera, including when the creature is just below the aiming point.
fn line_up(w: &mut World, turn: &Turn, s: &mut Walker) {
    let v = &mut s.vital;
    v.approach = 0.;
    if v.strike > 0 && v.contact != survivor::EMPTY {
        return;
    }
    v.tilt = 0.;
    if v.quiet || v.health <= 0. || turn.crowd.is_empty() {
        return;
    }
    let forward = Quat::from_axis_angle(Vec3::Y, s.yaw).rotate(-Vec3::Z);
    let mut nearest = 2.08 + if v.strike > 0 { 0.21 * v.force } else { 0. };
    for (_, a, foot) in &turn.crowd {
        if a.down != 0 || (foot.y - turn.me.feet.y).abs() > 0.68 {
            continue;
        }
        let delta = flat(*foot - turn.me.feet);
        let along = delta.dot(forward);
        let across = (delta - forward * along).length();
        if along < 0.2 || along > nearest || across > 0.148 + a.radius() {
            continue;
        }
        let low = a.kind == CREEL;
        let point = *foot + Vec3::Y * (a.pick(1.55, 0.84, 1.76) * a.scale);
        let vertical = math::atan2(point.y - turn.me.eye.y, along);
        let offset = vertical - s.pitch;
        if low && s.pitch > 0.064 && s.crouch < 0.4
            || offset.abs() > if low { 0.94 } else { 0.53 }
            || !between(w, turn.me.eye, point, turn.ground)
        {
            continue;
        }
        nearest = along;
        v.approach = along;
        v.tilt = offset.clamp(if low { -0.71 } else { -0.18 }, 0.127);
    }
}

fn contact(w: &mut World, turn: &mut Turn, s: &mut Walker) {
    use survivor::{CONTACT, DROP, EMPTY, GLANCE, HIT, MISS, WALL};
    let v = &mut s.vital;
    let phase = v.strike;
    if v.contact != EMPTY || !(CONTACT - 2..=CONTACT + 2).contains(&phase) {
        return;
    }
    let aim = (Quat::from_axis_angle(Vec3::Y, s.yaw)
        * Quat::from_axis_angle(Vec3::X, s.pitch + v.tilt))
    .rotate(-Vec3::Z);
    let right = Quat::from_axis_angle(Vec3::Y, s.yaw).rotate(Vec3::X);
    let extra = if phase < CONTACT {
        0.083 * (CONTACT - phase) as f32
    } else {
        0.
    };
    let from = turn.me.eye - Vec3::Y * 0.034 - right * (v.hand * (0.043 + extra));
    let length = 0.873 - 0.034 * s.pitch.max(0.) - 0.026 * phase.abs_diff(CONTACT) as f32;
    let wall = collide::among(w, turn.ground)
        .raycast(&Ray {
            origin: from,
            direction: aim,
            max: length + 0.067,
            filter: Filter::ALL,
        })
        .map(|h| h.distance);
    let mut nearest = wall.unwrap_or(length + 0.071);
    let mut found = None;
    for (index, (_, a, foot)) in turn.crowd.iter().enumerate() {
        if a.down > 0 || (*foot - turn.me.feet).length_squared() > 3.074 * 3.074 {
            continue;
        }
        for (center, radius) in targets(a, *foot) {
            let delta = center - from;
            let d = delta.dot(aim);
            if d < 0.03 {
                continue;
            }
            let side = (delta - aim * d).length();
            // Include the full padded hand and the travel between samples.
            let total = radius + 0.161;
            if side >= total {
                continue;
            }
            let range = (d - math::sqrt((total * total - side * side).max(0.))).max(0.121);
            if range >= nearest || range > length || !between(w, from, center, turn.ground) {
                continue;
            }
            let edge = side / total;
            nearest = range;
            found = Some((index, edge > 0.863));
        }
    }
    if let Some((index, weak)) = found {
        let a = &mut turn.crowd[index].1;
        let value = if weak {
            0.467
        } else {
            0.876 + v.force * 0.864 + 0.037 * s.speed.min(4.)
        };
        let drop = a.hurt(aim, v.hand, value * if v.soft { 1.4 } else { 1. }, false);
        a.last = turn.me.feet;
        a.memory = 416;
        a.route = 0;
        let kind = if drop {
            DROP
        } else if weak {
            GLANCE
        } else {
            HIT
        };
        v.result(kind, (nearest + 0.112).clamp(0.308, 0.858), a.id);
        v.push = -flat(aim) * (0.292 + v.force * 0.326);
    } else if let Some(distance) = wall {
        v.result(WALL, distance.clamp(0.247, 0.778), 0);
        v.push = -flat(aim) * 0.752;
    } else if phase >= CONTACT + 2 {
        v.result(MISS, 1., 0);
    }
}

pub fn step(
    w: &mut World,
    s: &mut Walker,
    player: Entity,
    args: &District,
    input: &Input,
    sources: &[&dyn Source],
) {
    let pos = w.require::<Transform>(player).0.translation;
    let feet = pos - Vec3::Y * CENTRE;
    let me = Observer {
        feet,
        eye: eyes(pos, s),
        aim: camera_rotation(s).rotate(-Vec3::Z),
        speed: s.speed,
        travel: flat(s.velocity).normalize_or_zero() * s.speed.min(5.65),
        lamp: s.lamp,
        crouch: s.crouch,
        loud: s.vital.strike >= 9 && s.vital.strike < 25 || s.impact > 0.38,
        concealed: s.vital.safe,
        disabled: s.vital.health <= 0.,
        soft: s.vital.soft,
        severe: s.vital.severe,
        tick: w.tick().0 as u32,
        progress: s.progress,
    };
    let mut crowd = Vec::with_capacity(8);
    let mut dormant = Vec::new();
    w.query::<(&Visitor, &Transform)>()
        .for_each_entity(|e, (v, t)| {
            let h = &args.haunts[v.id as usize - 1];
            let at = t.0.translation - Vec3::Y * v.center();
            let enabled = !masked(h, s.progress);
            let awake = enabled && (at - feet).length_squared() < 35. * 35.;
            let a = Visitor {
                enabled,
                awake,
                ..*v
            };
            if awake {
                crowd.push((e, a, at))
            } else if v.awake || v.enabled != enabled || v.down > 0 {
                dormant.push((e, a));
            }
        });
    let mut turn = Turn {
        me,
        ground: sources,
        walk: args,
        crowd,
    };
    for (e, mut a) in dormant {
        turn.clock(&mut a);
        a.velocity = Vec3::ZERO;
        a.memory = 0;
        a.route = 0;
        a.strike = 0;
        a.seen = false;
        a.heard = false;
        a.attention = 0.;
        *w.require_mut::<Visitor>(e) = a;
    }
    for msg in input.messages() {
        if msg.topic != "path" {
            continue;
        }
        let Ok(guide) = msg.value::<Guide>() else {
            continue;
        };
        if let Some((_, a, _)) = turn.crowd.iter_mut().find(|(_, a, _)| a.id == guide.id) {
            a.waypoint = guide.point;
            a.route = 26;
        }
    }
    line_up(w, &turn, s);
    contact(w, &mut turn, s);
    let mut threat = 0_f32;
    let mut push = Vec3::ZERO;
    for &(e, mut a, at) in &turn.crowd {
        let h = &args.haunts[a.id as usize - 1];
        let distance = (at - feet).length();
        let held = s.vital.pause > 0 && s.vital.body == a.id;
        if !held {
            turn.clock(&mut a);
            sense(w, &mut a, at, &me, sources);
            turn.attack(w, &mut a, at, s);
            let velocity = turn.steer(&mut a, at, h);
            turn.advance(w, e, &mut a, at, velocity);
        }
        if a.down == 0 && !s.vital.safe {
            if a.memory != 0 {
                let value = (1.196 - distance / 11.1).clamp(0., 1.);
                threat = threat.max(if a.blind { value * 0.38 } else { value });
            }
            let delta = flat(feet - at);
            let close = delta.length();
            let limit = RADIUS + a.radius() + if a.kind == CREEL { 0.094 } else { 0.024 };
            if close < limit && (feet.y - at.y).abs() < 1.066 && !a.blind {
                push += delta.normalize_or_zero() * (limit - close) * 0.712;
            }
        }
        *w.require_mut::<Visitor>(e) = a;
    }
    if push.length_squared() > 0.000001 {
        let delta = push * (0.156 / push.length().max(0.156));
        kinematic::walk_among(w, player, delta, sources);
    }
    s.vital.danger = toward(s.vital.danger, threat, 0.039);
}
