use super::*;
use host::{launch, step};
fn terrain(x: f32, y: f32, z: f32, w: f32, h: f32, d: f32) -> Block {
    Block {
        centre: Vec3::new(x, y, z),
        half: Vec3::new(w, h, d) * 0.5,
        rotation: Quat::IDENTITY,
        albedo: Vec3::new(0.7, 0.14, 0.02),
    }
}
fn room() -> District {
    District {
        blocks: vec![
            terrain(0., -0.5, 0., 24., 1., 24.),
            terrain(0., 2., -2., 10., 4., 0.25),
        ],
        ..District::default()
    }
}
fn view(sim: &mut Sim) -> ViewState {
    sim.present(&Settings::default());
    let e = sim.world().query::<&Walker>().iter().next().unwrap().0;
    *sim.looks().get::<ViewState>(e).unwrap()
}
fn play(sim: &mut Sim, ticks: u32, forward: f32, buttons: u32) -> ViewState {
    for _ in 0..ticks {
        step(
            sim,
            Controls {
                forward,
                buttons,
                ..Controls::default()
            },
        );
    }
    view(sim)
}
#[test]
fn wall_stops_walk_and_footfalls() {
    let game = &mut launch(room());
    let p = play(game, 120, 1., 1);
    let q = play(game, 90, 1., 1);
    assert!((q.position.z + 1.577).abs() < 0.01);
    assert!(q.state.grounded && p.state.stride > 0.);
    assert_eq!(q.state.stride, p.state.stride);
    assert!(q.state.speed < 0.01);
}
#[test]
fn falling_climbing_and_save_load_are_repeatable() {
    let mut hall = room();
    hall.blocks.truncate(1);
    for i in 1..=8 {
        let t = i as f32;
        hall.blocks
            .push(terrain(0., 0.09 * t, -0.6 - t * 0.36, 4., t * 0.18, 0.36));
    }
    let mut game = launch(hall);
    let p = play(&mut game, 75, 1., 0);
    assert!(p.position.y > 2.15 && p.state.grounded, "{:?}", p.position);
    let mut loaded = Sim::load::<BellBelow>(&game.save()).unwrap();
    play(&mut game, 50, 1., 0);
    play(&mut loaded, 50, 1., 0);
    assert_eq!(game.hash(), loaded.hash());
    let q = play(&mut game, 50, 0., 0);
    assert!(q.state.grounded && q.position.y < 0.90);
}
#[test]
fn light_respects_surface_colour_and_toggle() {
    let game = &mut launch(room());
    let p = play(game, 1, 0., 8);
    let lit = p.state.glow[0];
    assert!(lit.centre.z < -1.7 && lit.normal.z > 0.99);
    assert!(lit.intensity.x > 4. * lit.intensity.y && lit.intensity.y > 0.);
    let q = play(game, 1, 0., 8);
    assert_eq!(q.state.glow, [bounce::Sample::default(); bounce::COUNT]);
}
#[test]
fn a_signal_needs_clear_sight_and_its_prerequisite() {
    let mut layout = room();
    layout.signals.push(Signal {
        number: 3,
        point: Vec3::new(0., 1.5, -2.55),
        requires: 1,
        frequency: 0,
    });
    let game = &mut launch(layout.clone());
    assert_eq!(play(game, 1, 0., 4).state.focus, -1);
    layout.blocks.truncate(1);
    let p = play(&mut launch(layout.clone()), 1, 0., 4);
    assert_eq!((p.state.event, p.state.progress), (131, 0));
    layout.progress = 1;
    let q = play(&mut launch(layout), 1, 0., 4);
    assert_eq!((q.state.event, q.state.progress), (3, 9));
}
fn receiver() -> Sim {
    let mut layout = room();
    layout.signals.push(Signal {
        number: 2,
        point: Vec3::new(0., 1.421, -1.42),
        requires: 0,
        frequency: 976,
    });
    launch(layout)
}
fn turn(sim: &mut Sim, amount: i32) {
    step(
        sim,
        Controls {
            dial: amount,
            ..Controls::default()
        },
    )
}
#[test]
fn tuning_requires_a_steady_signal_and_survives_a_checkpoint() {
    let mut sim = receiver();
    let first = play(&mut sim, 1, 0., 4);
    assert_eq!((first.state.radio.active, first.state.radio.dial), (3, 903));
    turn(&mut sim, 73);
    let held = play(&mut sim, 28, 1., 0);
    assert_eq!(held.position, first.position);
    assert!(held.state.radio.hold() > 0.5);
    assert_eq!(held.state.radio.reception(), 1.);
    turn(&mut sim, -7);
    assert_eq!(play(&mut sim, 90, 0., 0).state.radio.hold(), 0.);
    turn(&mut sim, 7);
    let pending = play(&mut sim, 46, 0., 0);
    assert_eq!(pending.state.progress, 0);
    let mut saved = Sim::load::<BellBelow>(&sim.save()).unwrap();
    let q = play(&mut sim, 1, 0., 0);
    assert_eq!(
        (q.state.event, q.state.progress, q.state.radio.active),
        (2, 4, 0)
    );
    play(&mut saved, 1, 0., 0);
    assert_eq!(sim.hash(), saved.hash());
    let replay = play(&mut sim, 1, 0., 4);
    assert_eq!((replay.state.sequence, replay.state.radio.active), (2, 0));
}
#[test]
fn leaving_a_receiver_discards_partial_tuning() {
    let mut sim = receiver();
    play(&mut sim, 1, 0., 4);
    turn(&mut sim, i32::MIN);
    assert_eq!(view(&mut sim).state.radio.dial, 870);
    turn(&mut sim, i32::MAX);
    assert_eq!(view(&mut sim).state.radio.dial, 1080);
    turn(&mut sim, -104);
    let left = play(&mut sim, 1, 0., 32);
    assert_eq!(
        (
            left.state.radio.active,
            left.state.progress,
            left.state.event
        ),
        (0, 0, -1)
    );
}
#[test]
fn local_switches_resume_without_affecting_the_rescue() {
    let mut hall = room();
    hall.progress = 0x1000f;
    hall.signals.push(Signal {
        number: 14,
        point: Vec3::new(0., 1.5, -1.3),
        requires: 0,
        frequency: 0,
    });
    let mut sim = launch(hall);
    let start = play(&mut sim, 1, 0., 4).state;
    assert_eq!((start.event, start.progress), (14, 0x1400f));
    let mut loaded = Sim::load::<BellBelow>(&sim.save()).unwrap();
    assert_eq!(play(&mut loaded, 90, 0., 0).state.progress, start.progress);
    let stop = play(&mut loaded, 1, 0., 4).state;
    assert_eq!((stop.sequence, stop.progress), (2, 0x1000f));
}
#[test]
fn horn_needs_two_distinct_pulls_after_the_pilot_call() {
    let mut district = room();
    district.signals.push(Signal {
        number: 4,
        point: Vec3::new(0., 1.5, -1.4),
        requires: 15,
        frequency: 0,
    });
    assert_eq!(
        play(&mut launch(district.clone()), 1, 0., 4).state.event,
        132
    );
    district.progress = 15;
    let mut sim = launch(district);
    let one = play(&mut sim, 1, 0., 4);
    assert_eq!((one.state.event, one.state.progress & 31), (68, 15));
    assert_eq!(play(&mut sim, 144, 0., 4).state.sequence, 1);
    play(&mut sim, 5, 0., 0);
    let two = play(&mut sim, 1, 0., 4);
    assert_eq!((two.state.event, two.state.progress & 31), (4, 31));
}

fn carousel() -> Sim {
    let mut layout = room();
    layout.blocks.truncate(1);
    layout.wheel = wheel::Wheel {
        hub: Vec3::new(0., 22., -2.),
        yaw: 0.6,
        radius: 20.,
        drop: 2.,
    };
    layout.signals.push(Signal {
        number: 21,
        point: Vec3::new(0., 1.6, -1.8),
        requires: 0,
        frequency: 0,
    });
    let mut game = launch(layout);
    play(&mut game, 1, 0., 4);
    game
}

#[test]
fn observation_wheel_round_trip_and_midair_checkpoint() {
    let mut g = carousel();
    let dock = view(&mut g);
    assert_eq!(dock.state.event, 21);
    let top = play(&mut g, wheel::TRIP / 2 - 1, 1., 3);
    assert!((top.position.y - 40.687).abs() < 0.01);
    assert!(!top.state.grounded && top.state.focus < 0);
    assert!((top.state.ride.angle() - std::f32::consts::PI).abs() < 0.0001);
    let mut copy = Sim::load::<BellBelow>(&g.save()).unwrap();
    let back = play(&mut g, wheel::TRIP / 2, 0., 0);
    play(&mut copy, wheel::TRIP / 2, 0., 0);
    assert_eq!(g.hash(), copy.hash());
    assert_eq!(back.position, dock.position);
    assert_eq!(back.state.ride.tick, 0);
    assert!(back.state.grounded);
}

#[test]
fn wheel_skip_lands_clear_of_the_chassis() {
    let mut g = carousel();
    let dock = view(&mut g);
    play(&mut g, 363, 0., 0);
    step(
        &mut g,
        Controls {
            turn: 0.741,
            buttons: 4,
            ..Controls::default()
        },
    );
    let soon = play(&mut g, 15, 0., 0);
    assert!(soon.state.ride.status() < 0.);
    let back = play(&mut g, 93, 0., 0);
    assert_eq!(back.position, dock.position);
    assert!(back.state.grounded);
    assert_eq!(back.state.yaw, 0.741);
    assert_eq!(back.state.progress, 1 << 21);
}

#[test]
fn terrain_is_the_same_surface_for_feet_and_reflected_light() {
    let mut hills = District {
        ground: Ground {
            corner: Vec3::new(-3., 0., -17.),
            width: 6,
            depth: 20,
            spacing: 1.,
            samples: (0..21).flat_map(|z| [0.19 * (20 - z) as f32; 7]).collect(),
        },
        origin: Vec3::new(0., 0.57, 0.),
        pitch: -0.58,
        ..District::default()
    };
    hills.signals.push(Signal {
        number: 1,
        point: Vec3::new(0., -0.4, -2.),
        requires: 0,
        frequency: 0,
    });
    let mut sim = launch(hills);
    let at = play(&mut sim, 1, 0., 8);
    assert_eq!(at.state.focus, -1);
    assert!(at.state.glow[0].intensity.x > 0.);
    let high = play(&mut sim, 140, 1., 1);
    assert!(high.position.z < -10.);
    assert!((high.position.y - CENTRE - (3. - high.position.z) * 0.19).abs() < 0.04);
    let before = high.state.glow[0];
    assert!(
        before.normal.y > 0.95 && before.normal.z > 0.15,
        "{before:?}"
    );
    assert!((before.centre.y - (3. - before.centre.z) * 0.19).abs() < 0.065);
}

#[test]
fn keepsake_can_be_found_early_and_returned_only_once_the_ferry_is_in_port() {
    let mut booth = room();
    booth.signals.push(Signal {
        number: 17,
        point: Vec3::new(0., 1., -1.3),
        requires: 0,
        frequency: 0,
    });
    let mut sim = launch(booth);
    let picked = play(&mut sim, 1, 0., 4).state;
    assert_eq!((picked.event, picked.progress), (17, 1 << 17));
    let mut loaded = Sim::load::<BellBelow>(&sim.save()).unwrap();
    assert_eq!(play(&mut loaded, 2, 0., 4).state.focus, -1);
    let mut landing = room();
    landing.signals.push(Signal {
        number: 18,
        point: Vec3::new(0., 1.4, -1.3),
        requires: (1 << 17) | (1 << 4),
        frequency: 0,
    });
    landing.progress = picked.progress;
    assert_eq!(play(&mut launch(landing.clone()), 1, 0., 4).state.focus, -1);
    landing.progress = 31;
    assert_eq!(
        play(&mut launch(landing.clone()), 1, 0., 4).state.event,
        146
    );
    landing.progress |= picked.progress;
    let end = play(&mut launch(landing), 1, 0., 4).state;
    assert_eq!(end.event, 18);
    assert_eq!(end.progress, 31 | (1 << 17) | (1 << 18));
}

#[test]
fn lost_property_line_swings_wraps_saves_and_brakes() {
    let mut depot = room();
    depot.circuit = 45.06;
    depot.signals.push(Signal {
        number: 27,
        point: Vec3::new(0., 1.45, -1.48),
        requires: 0,
        frequency: 0,
    });
    let mut game = launch(depot);
    let on = play(&mut game, 1, 0., 4).state;
    assert_eq!(on.progress, 1 << 27);
    let before = play(&mut game, 55, 0., 0).state.line;
    assert!(before.speed > 0.53 && before.pitch < -0.034);
    let mut copy = Sim::load::<BellBelow>(&game.save()).unwrap();
    let full = play(&mut game, 1860, 0., 0).state.line;
    assert_eq!(full, play(&mut copy, 1860, 0., 0).state.line);
    assert!(full.distance > 0.1 && full.distance < 5.2 && full.speed == 1.53);
    let off = play(&mut game, 1, 0., 4).state;
    assert_eq!(off.progress, 0);
    let braking = play(&mut game, 35, 0., 0).state.line;
    assert!(braking.pitch > 0.04 && braking.speed > 0.);
    let stopped = play(&mut game, 1200, 0., 0).state.line;
    assert_eq!((stopped.speed, stopped.pitch, stopped.rate), (0., 0., 0.));
    assert_eq!(stopped, play(&mut game, 120, 0., 0).state.line);
}

#[test]
fn discoveries_on_different_words_remain_independent() {
    let mut layout = room();
    layout.signals.push(Signal {
        number: 52,
        point: Vec3::new(0., 1.45, -1.48),
        requires: (1 << 32) | 1,
        frequency: 0,
    });
    layout.progress = 1;
    assert_eq!(play(&mut launch(layout.clone()), 1, 0., 4).state.event, 180);
    layout.progress |= 1 << 32;
    let mut game = launch(layout);
    let after = play(&mut game, 1, 0., 4).state;
    assert_eq!(after.event, 52);
    assert_eq!(after.progress, (1 << 52) | (1 << 32) | 1);
    let mut copy = Sim::load::<BellBelow>(&game.save()).unwrap();
    assert_eq!(play(&mut copy, 2, 0., 0).state.progress, after.progress);
}

#[test]
fn survey_plates_do_not_count_as_exposures() {
    let mut layout = room();
    let lock = 1 << 38;
    let plate = 1 << 40;
    layout.signals.push(Signal {
        number: 40,
        point: Vec3::new(0., 1.27, -0.72),
        requires: lock,
        frequency: 0,
    });
    layout.tripods.push(photograph::Tripod {
        number: 40,
        floor: Vec3::ZERO,
        subject: Vec3::new(0., 1.6, -13.),
        power: 200,
    });
    let photograph = |sim: &mut Sim, dial, turn| {
        step(
            sim,
            Controls {
                buttons: 64,
                dial,
                turn,
                ..Controls::default()
            },
        );
        view(sim).state
    };
    let mut locked = launch(layout.clone());
    assert_eq!(play(&mut locked, 1, 0., 4).state.event, 168);
    assert_eq!(photograph(&mut locked, 200, 0.).progress, 0);
    layout.progress = lock;
    let mut game = launch(layout.clone());
    let read = play(&mut game, 1, 0., 4).state;
    assert_eq!((read.event, read.progress), (104, lock));
    assert_eq!(photograph(&mut game, 100, 0.).progress, lock);
    assert_eq!(photograph(&mut game, 200, 0.34).progress, lock);
    let mut restored = Sim::load::<BellBelow>(&game.save()).unwrap();
    for s in [&mut game, &mut restored] {
        let first = photograph(s, 200, -0.34);
        assert_eq!((first.progress, first.event), (lock | plate, 40));
        assert_eq!(photograph(s, 200, 0.).sequence, first.sequence);
    }
    assert_eq!(game.hash(), restored.hash());
    layout.origin = Vec3::new(0., 0., 2.1);
    assert_eq!(photograph(&mut launch(layout), 200, 0.).progress, lock);
}

fn field_unit(progress: u64) -> Sim {
    let mut hall = room();
    hall.progress = progress;
    hall.signals.push(Signal {
        number: recorder::UNIT,
        point: Vec3::new(0., 1.133, -1.117),
        requires: 0,
        frequency: 0,
    });
    launch(hall)
}

fn press(sim: &mut Sim, key: i32, buttons: u32) -> Walker {
    step(
        sim,
        Controls {
            dial: key,
            buttons: buttons | 128,
            ..Controls::default()
        },
    );
    view(sim).state
}

#[test]
fn listen_for_five_calls_then_reply_and_replay_from_a_checkpoint() {
    let before = (1u64 << 45) | (1 << 2);
    let mut sim = field_unit(before);
    let start = play(&mut sim, 1, 0., 4);
    assert_eq!(start.state.recorder.mode, recorder::LISTEN);
    let mut song = Vec::new();
    for _ in 0..302 {
        let v = play(&mut sim, 1, 1., 11);
        let r = v.state.recorder;
        if r.age == 0 && r.key != 0 {
            song.push(r.key);
        }
        assert!(!v.state.lamp);
        assert_eq!(v.position, start.position);
        assert_eq!(v.state.progress, before);
    }
    assert_eq!(song, recorder::CALLS);
    assert_eq!(press(&mut sim, 1, 0).recorder.matched, 1);
    let mut loaded = Sim::load::<BellBelow>(&sim.save()).unwrap();
    for g in [&mut sim, &mut loaded] {
        for &note in &song[1..] {
            press(g, note.into(), 0);
        }
        let v = play(g, 41, 0., 0).state;
        assert_eq!(v.event, 44);
        assert_eq!(v.sequence, 1);
        assert_eq!(v.progress, before | (1 << 44));
        assert_eq!(v.recorder.mode, 0);
    }
    let mut replay = field_unit(view(&mut loaded).state.progress);
    play(&mut replay, 1, 0., 4);
    let v = play(&mut replay, 400, 0., 0).state;
    assert_eq!((v.recorder.mode, v.sequence, v.event), (0, 1, 44));
}

#[test]
fn wrong_pitch_rewinds_and_cancel_wins_over_a_keypress() {
    let mut sim = field_unit(0);
    play(&mut sim, 1, 0., 4);
    assert_eq!(press(&mut sim, 1, 0).recorder.matched, 0);
    play(&mut sim, 300, 0., 0);
    assert_eq!(press(&mut sim, -1, 0).recorder.mode, recorder::REPLY);
    assert_eq!(press(&mut sim, 2, 0).recorder.mode, recorder::REWIND);
    assert_eq!(
        play(&mut sim, 60, 0., 0).state.recorder.mode,
        recorder::LISTEN
    );
    assert_eq!(press(&mut sim, 4, 0).recorder.mode, recorder::REWIND);
    play(&mut sim, 360, 0., 0);
    for note in [1, 3, 2, 1] {
        press(&mut sim, note, 0);
    }
    let cancelled = press(&mut sim, 3, 32 | 4);
    assert_eq!(cancelled.recorder.mode, 0);
    assert_eq!((cancelled.progress, cancelled.sequence), (0, 0));
    play(&mut sim, 1, 0., 4);
    assert_eq!(view(&mut sim).state.recorder.mode, recorder::LISTEN);
}

mod encounters;
