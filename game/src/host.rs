//! The web renderer consumes a compact snapshot of each Exact presentation.
//! One WebAssembly instance owns one world, its layout and output buffer.
use super::*;
use std::cell::RefCell;

#[derive(Default)]
struct Host {
    layout: District,
    live: Option<Session>,
}
const WIDTH: usize = 32;
struct Session {
    cast: Vec<Entity>,
    pulse: [f32; (encounter::MAX + 1) * WIDTH],
    sim: Sim,
    player: Entity,
    frame: [f32; 158],
}
thread_local! { static GAME: RefCell<Host> = RefCell::new(Host::default()); }

pub fn launch(layout: District) -> Sim {
    Sim::new::<BellBelow>(
        layout,
        0x13bc,
        Identity {
            logic: 0x42454c4c42454c01,
            content: 0x106,
        },
    )
    .unwrap()
}

pub fn step(sim: &mut Sim, input: Controls) {
    sim.send("drive", input).unwrap();
    sim.step(1);
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn clear() {
    GAME.with_borrow_mut(|h| *h = Host::default());
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn obstacle(
    x: f32,
    y: f32,
    z: f32,
    w: f32,
    h: f32,
    d: f32,
    yaw: f32,
    pitch: f32,
    roll: f32,
    r: f32,
    g: f32,
    b: f32,
) {
    let rotation = Quat::from_axis_angle(Vec3::Y, yaw)
        * Quat::from_axis_angle(Vec3::X, pitch)
        * Quat::from_axis_angle(Vec3::Z, roll);
    GAME.with_borrow_mut(|host| {
        host.layout.blocks.push(Block {
            centre: Vec3::new(x, y, z),
            half: Vec3::new(w, h, d) * 0.5,
            rotation,
            albedo: Vec3::new(r, g, b),
        })
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn heights(x: f32, z: f32, width: i32, depth: i32, spacing: f32) -> *mut f32 {
    assert!((1..=512).contains(&width) && (1..=512).contains(&depth) && spacing > 0.);
    GAME.with_borrow_mut(|host| {
        let grid = &mut host.layout.ground;
        *grid = Ground {
            corner: Vec3::new(x, 0., z),
            width,
            depth,
            spacing,
            samples: vec![0.; ((width + 1) * (depth + 1)) as usize],
        };
        grid.samples.as_mut_ptr()
    })
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn wheel(x: f32, y: f32, z: f32, yaw: f32, radius: f32, drop: f32) {
    GAME.with_borrow_mut(|host| {
        host.layout.wheel = wheel::Wheel {
            hub: Vec3::new(x, y, z),
            yaw,
            radius,
            drop,
        }
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn conveyor(length: f32, distance: f32, speed: f32, pitch: f32, rate: f32) {
    GAME.with_borrow_mut(|host| {
        host.layout.circuit = length;
        host.layout.line = conveyor::Line {
            distance,
            speed,
            pitch,
            rate,
        };
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn marker(number: u32, x: f32, y: f32, z: f32, requires: f64, frequency: i32) {
    assert!(number < 53 && (frequency == 0 || (870..=1080).contains(&frequency)));
    GAME.with_borrow_mut(|host| {
        host.layout.signals.push(Signal {
            number: number as u8,
            point: Vec3::new(x, y, z),
            requires: requires as u64,
            frequency,
        })
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn tripod(
    number: u32,
    x: f32,
    y: f32,
    z: f32,
    tx: f32,
    ty: f32,
    tz: f32,
    power: i32,
) {
    assert!((1..53).contains(&number) && (100..=800).contains(&power));
    GAME.with_borrow_mut(|host| {
        host.layout.tripods.push(photograph::Tripod {
            number: number as u8,
            floor: Vec3::new(x, y, z),
            subject: Vec3::new(tx, ty, tz),
            power,
        });
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn resident(
    kind: u32,
    x: f32,
    y: f32,
    z: f32,
    tx: f32,
    ty: f32,
    tz: f32,
    yaw: f32,
    scale: f32,
    requires: f64,
    ban: f64,
) {
    GAME.with_borrow_mut(|host| {
        host.layout.haunts.push(encounter::Haunt {
            kind,
            foot: Vec3::new(x, y, z),
            end: Vec3::new(tx, ty, tz),
            yaw,
            scale,
            requires: requires as u64,
            ban: ban as u64,
        });
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn haven(x: f32, y: f32, z: f32, radius: f32, requires: f64) {
    GAME.with_borrow_mut(|host| {
        host.layout.shelters.push(encounter::Shelter {
            point: Vec3::new(x, y, z),
            radius,
            requires: requires as u64,
        })
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn survival(health: f32, grace: u32) {
    GAME.with_borrow_mut(|h| {
        h.layout.survival = true;
        h.layout.initial_health = health;
        h.layout.mercy = grace;
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn direct(id: u32, x: f32, y: f32, z: f32) {
    GAME.with_borrow_mut(|h| {
        h.live
            .as_mut()
            .unwrap()
            .sim
            .send(
                "path",
                encounter::Guide {
                    id,
                    point: Vec3::new(x, y, z),
                },
            )
            .unwrap();
    });
}

// The call to present() commits a single tick to both tables. Reading
// this one never requests another presentation or advances the tick.
#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn pulse() -> *const f32 {
    GAME.with_borrow(|host| host.live.as_ref().unwrap().pulse.as_ptr())
}

fn torso(a: survivor::Vital, count: usize) -> [f32; WIDTH] {
    [
        count as f32,
        a.health,
        a.energy,
        a.ready,
        a.guard,
        a.inspect,
        a.hand,
        a.strike as f32 / survivor::DURATION as f32,
        a.force,
        a.reach,
        a.contact as f32,
        a.contact_serial as f32,
        a.swing_serial as f32,
        a.shock as f32 / 36.,
        a.source,
        a.impact as f32,
        a.impact_serial as f32,
        a.pause as f32,
        a.death as f32 / 60.,
        a.danger,
        f32::from(a.safe),
        a.fatigue,
        a.damage,
        a.body as f32,
        a.protected as f32 / 60.,
        f32::from(a.strain),
        a.braced as f32 / 60.,
        a.push.x,
        a.push.z,
        a.tilt,
        a.approach,
        0.,
    ]
}

fn figure(look: &encounter::Figure) -> [f32; WIDTH] {
    let a = look.state;
    let p = look.foot;
    [
        a.id as f32,
        a.kind as f32,
        p.x,
        p.y,
        p.z,
        a.yaw,
        a.scale,
        a.attention,
        a.gaze,
        a.pitch,
        a.strike as f32 / a.beats() as f32,
        a.hand,
        a.hurt as f32 / 43.,
        a.side,
        a.sink(),
        (a.daze as f32 / 49.).min(1.),
        math::sin(a.cry as f32 * std::f32::consts::PI / 94.),
        a.still,
        a.notice as f32,
        a.serial as f32,
        a.memory as f32 / 60.,
        a.destination.x,
        a.destination.y,
        a.destination.z,
        f32::from(a.awake),
        f32::from(a.seen),
        f32::from(a.heard),
        a.route as f32,
        a.stuck as f32,
        f32::from(a.enabled),
        a.down as f32,
        a.resistance,
    ]
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn spawn(x: f32, y: f32, z: f32, yaw: f32, pitch: f32, progress: f64) {
    GAME.with_borrow_mut(|host| {
        let layout = District {
            origin: Vec3::new(x, y, z),
            yaw,
            pitch,
            progress: progress as u64,
            ..host.layout.clone()
        };
        let sim = launch(layout);
        let player = sim.world().query::<&Walker>().iter().next().unwrap().0;
        let cast = sim
            .world()
            .query::<&encounter::Visitor>()
            .iter()
            .map(|(e, _)| e)
            .collect();
        host.live = Some(Session {
            cast,
            pulse: [0.; (encounter::MAX + 1) * WIDTH],
            sim,
            player,
            frame: [0.; 158],
        });
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn drive(right: f32, forward: f32, turn: f32, tilt: f32, buttons: u32, dial: i32) {
    GAME.with_borrow_mut(|host| {
        let game = host.live.as_mut().unwrap();
        step(
            &mut game.sim,
            Controls {
                right,
                forward,
                turn,
                tilt,
                buttons,
                dial,
            },
        );
    });
}

#[cfg_attr(target_arch = "wasm32", no_mangle)]
pub extern "C" fn present() -> *const f32 {
    GAME.with_borrow_mut(|host| {
        let Session {
            sim,
            player,
            frame,
            cast,
            pulse,
        } = host.live.as_mut().unwrap();
        sim.present(&Settings::default());
        let looks = sim.looks();
        let view = looks.get::<ViewState>(*player).unwrap();
        let s = view.state;
        let eye = eyes(view.position, &s);
        let now = sim.tick().0 as f32 / 60.;
        let sun = looks.instances::<Sun>().next().unwrap().1;
        let lamp = looks.instances::<Lamp>().next().unwrap().1;
        let torch = looks
            .get::<Spot>(*player)
            .copied()
            .unwrap_or_else(flashlight);
        let [sr, sg, sb] = sun.colour;
        let [lr, lg, lb] = lamp.colour;
        let [tr, tg, tb] = torch.lamp.colour;
        frame[0..20].copy_from_slice(&[
            eye.x,
            eye.y,
            eye.z,
            s.yaw,
            s.pitch,
            s.speed,
            s.stride,
            s.breath,
            s.impact,
            s.crouch,
            f32::from(s.grounded),
            f32::from(s.lamp),
            f32::from(s.progress as u16),
            s.focus as f32,
            s.event as f32,
            s.sequence as f32,
            view.position.y - CENTRE,
            now,
            s.velocity.x,
            s.velocity.z,
        ]);
        frame[20..40].copy_from_slice(&[
            -sun.direction.x,
            -sun.direction.y,
            -sun.direction.z,
            sun.illuminance,
            sr,
            sg,
            sb,
            lamp.intensity,
            lr,
            lg,
            lb,
            lamp.range,
            tr,
            tg,
            tb,
            torch.lamp.intensity,
            torch.lamp.range,
            math::cos(torch.outer),
            math::cos(torch.inner),
            s.velocity.y,
        ]);
        for (i, sample) in s.glow.into_iter().enumerate() {
            let bounce::Sample {
                centre: p,
                normal: n,
                intensity: c,
            } = sample;
            let k = 40 + 9 * i;
            frame[k..k + 9].copy_from_slice(&[p.x, p.y, p.z, n.x, n.y, n.z, c.x, c.y, c.z]);
        }
        frame[121..128].copy_from_slice(&[
            s.radio.active as f32,
            s.radio.dial as f32,
            s.radio.reception(),
            s.radio.hold(),
            s.horn_delay as f32 / 60.,
            s.ride.status(),
            s.ride.angle(),
        ]);
        // The browser can persist 53 exact integer bits. Carry them as
        // 16 + 16 + 21 so the f32 snapshot never discards the first flag.
        frame[135..142].copy_from_slice(&s.recorder.snapshot());
        frame[142..158].copy_from_slice(&s.panel.snapshot());
        frame[134] = photograph::sight(&s, eye, &host.layout.tripods) as f32;
        frame[133] = (s.progress >> 32) as f32;
        frame[128] = f32::from((s.progress >> 16) as u16);
        frame[129..133].copy_from_slice(&[
            s.line.distance,
            s.line.speed,
            s.line.pitch,
            s.line.rate,
        ]);
        if host.layout.survival {
            pulse[0..WIDTH].copy_from_slice(&torso(s.vital, cast.len()));
            for (i, e) in cast.iter().enumerate() {
                let look = looks.get::<encounter::Figure>(*e).unwrap();
                let k = WIDTH * (1 + i);
                pulse[k..k + WIDTH].copy_from_slice(&figure(look));
            }
        }
        frame.as_ptr()
    })
}
