use super::*;
use crate::encounter::{Figure, Haunt, Shelter, Visitor, CLERK, CREEL, TOLLER};
use crate::survivor::{DROP, GUARD, HIT, HOLD, MISS, SWING, WALL};

fn block(kind: u32, d: f32) -> District {
    let mut layout = room();
    layout.blocks.truncate(1);
    layout.survival = true;
    layout.haunts.push(Haunt {
        kind,
        foot: Vec3::new(0., 0., -d),
        end: Vec3::new(0., 0., -d),
        scale: 1.,
        ..Haunt::default()
    });
    layout
}
fn visitor(game: &mut Sim) -> Figure {
    game.present(&Settings::default());
    let e = game.world().query::<&Visitor>().iter().next().unwrap().0;
    *game.looks().get::<Figure>(e).unwrap()
}
fn until(game: &mut Sim, condition: impl Fn(Visitor) -> bool) -> Visitor {
    for _ in 0..1800 {
        step(game, Controls::default());
        let v = visitor(game).state;
        if condition(v) {
            return v;
        }
    }
    panic!("unreached {:?}", visitor(game));
}
#[test]
fn three_different_walks_announce_then_land_once() {
    for kind in [CLERK, CREEL, TOLLER] {
        let game = &mut launch(block(kind, 5.21));
        let initial = play(game, 60, 0., 0);
        let enemy = visitor(game);
        let displacement = enemy.foot.z + 5.21;
        assert!(enemy.state.seen);
        assert!(displacement > 0.441 && displacement < 1.42, "{enemy:?}");
        assert_eq!(initial.state.vital.health, 100.);
        let v = until(game, |a| a.strike == 1);
        let i = (v.beats() * 617 + 500) / 1000;
        assert_eq!(play(game, i - 2, 0., 0).state.vital.health, 100.);
        let struck = play(game, 1, 0., 0);
        assert!(
            struck.state.vital.health < 82.,
            "{kind} {:?}",
            visitor(game)
        );
        let recover = play(game, v.beats() - i + 13, 0., 0);
        assert_eq!(struck.state.vital.health, recover.state.vital.health);
        assert_eq!(recover.state.vital.impact_serial, 1);
    }
}
#[test]
fn sidestep_after_commit_and_perfect_guard() {
    for kind in [CLERK, CREEL, TOLLER] {
        for evade in [true, false] {
            let game = &mut launch(block(kind, 1.324));
            let v = until(game, |a| a.strike == a.beats() / 4 + 1);
            let n = (v.beats() * 617 + 500) / 1000 - v.strike;
            for i in 0..n {
                step(
                    game,
                    Controls {
                        right: f32::from(evade),
                        buttons: if !evade && i + 8 >= n { GUARD } else { 0 },
                        ..Default::default()
                    },
                );
            }
            let p = view(game);
            assert_eq!(p.state.vital.health, 100.);
            if evade {
                assert_eq!(p.state.vital.impact_serial, 0);
            } else {
                assert_eq!(p.state.vital.impact, 1);
                assert!(visitor(game).state.daze > 60);
            }
        }
    }
}
#[test]
fn an_intervening_partition_stops_sight_motion_and_contact() {
    let mut area = block(CLERK, 1.);
    area.blocks.push(terrain(0., 1., -0.5, 7., 2., 0.136));
    let game = &mut launch(area);
    play(game, 1, 0., SWING);
    let p = play(game, 33, 0., 0);
    assert_eq!(p.state.vital.contact, WALL);
    assert_eq!(p.state.vital.body, 0);
    assert!(!visitor(game).state.seen);
    assert_eq!(play(game, 371, 0., 0).state.vital.health, 100.);
    let other = visitor(game);
    assert!(other.foot.z < -0.841);
    assert_eq!(other.state.strike, 0);
}
#[test]
fn light_holds_the_creel_until_the_beam_leaves() {
    let mut area = block(CREEL, 2.21);
    area.pitch = -0.437;
    let game = &mut launch(area);
    play(game, 1, 0., 8);
    play(game, 140, 0., 0);
    let trapped = visitor(game);
    assert!(trapped.state.still > 0.99);
    assert!((trapped.foot.z + 2.21).abs() < 0.03);
    play(game, 1, 0., 8);
    play(game, 21, 0., 0);
    assert_eq!(visitor(game).foot, trapped.foot);
    until(game, |a| a.strike > 0);
}
#[test]
fn a_swing_selects_one_skin_and_checks_angle_and_height() {
    for (kind, d, pitch, result) in [
        (CLERK, 1.102, 0., HIT),
        (TOLLER, 1.02, -0.21, HIT),
        (CREEL, 1.281, -0.674, HIT),
        (CREEL, 1.281, 0.136, MISS),
        (CLERK, 3., 0., MISS),
        (CLERK, 1.18, 1.28, MISS),
    ] {
        let mut area = block(kind, d);
        area.pitch = pitch;
        let game = &mut launch(area);
        play(game, 1, 0., SWING);
        let v = play(game, 31, 0., 0).state.vital;
        assert_eq!(v.contact, result, "{kind} {d} {pitch} {v:?}");
        assert_eq!(v.contact_serial, 1);
        assert_eq!(v.body, u32::from(result == HIT));
    }
}
#[test]
fn consecutive_contacts_ground_a_visitor_then_it_recovers() {
    let game = &mut launch(block(CLERK, 1.221));
    for i in 0..2 {
        play(game, 1, 0., SWING | HOLD);
        play(game, 31, 0., HOLD);
        let v = play(game, 34, 0., 0).state.vital;
        assert_eq!(
            v.contact,
            if i == 0 { HIT } else { DROP },
            "{v:?}, {:?}",
            visitor(game)
        );
    }
    play(game, 70, 0., 0);
    assert_eq!(visitor(game).state.sink(), 1.);
    let risen = until(game, |v| v.down == 0);
    assert!(risen.wait > 0);
    assert_eq!(view(game).state.vital.health, 100.);
}
#[test]
fn only_audible_activity_alerts_the_toller_behind_kit() {
    let game = &mut launch(block(TOLLER, -9.6));
    play(game, 28, 1., 16);
    let v = visitor(game).state;
    assert!(!v.heard && !v.seen && v.memory == 0);
    play(game, 54, 1., 1);
    let v = visitor(game).state;
    assert!(v.heard && v.memory > 0);
    play(game, 13, 0., 0);
    assert!(visitor(game).state.memory > 0);
}
#[test]
fn a_lit_room_is_safe_and_a_mid_swing_save_replays() {
    let mut layout = block(CLERK, 1.311);
    layout.shelters.push(Shelter {
        point: Vec3::ZERO,
        radius: 2.,
        requires: 0,
    });
    let game = &mut launch(layout);
    assert!(play(game, 240, 0., 0).state.vital.safe);
    assert_eq!(visitor(game).state.memory, 0);
    play(game, 1, 0., SWING);
    play(game, 12, 0., 0);
    let mut loaded = Sim::load::<BellBelow>(&game.save()).unwrap();
    for i in 0..200 {
        let cmd = Controls {
            buttons: if i % 57 == 55 { SWING } else { 0 },
            ..Controls::default()
        };
        for scene in [&mut *game, &mut loaded] {
            step(scene, cmd);
        }
    }
    assert_eq!(game.hash(), loaded.hash());
    assert_eq!(visitor(game), visitor(&mut loaded));
}

#[test]
fn release_steps_into_visible_reach_without_steering_the_camera() {
    for (kind, pitch) in [(CLERK, 0.), (CREEL, 0.), (CREEL, -0.16), (TOLLER, 0.)] {
        for d in [1.05, 1.45, 1.73, 1.95] {
            let mut layout = block(kind, d);
            layout.pitch = pitch;
            let mut game = launch(layout);
            play(&mut game, 1, 0., SWING);
            let mut contacts = 0;
            let mut previous = 0;
            for _ in 1..34 {
                let state = play(&mut game, 1, 0., 0);
                let v = state.state.vital;
                if v.contact_serial != previous {
                    assert_eq!(v.contact, HIT, "kind {kind} range {d} pitch {pitch} {v:?}");
                    assert_eq!(v.body, 1);
                    assert!((14..=18).contains(&v.strike));
                    assert_eq!(state.state.yaw, 0.);
                    assert_eq!(state.state.pitch, pitch);
                    assert!(state.position.z >= -0.71);
                    if d < 1.1 {
                        assert!(state.position.z >= -0.08);
                    }
                    if kind == CREEL {
                        assert!(v.tilt < -0.2);
                    }
                    contacts += 1;
                    previous = v.contact_serial;
                }
            }
            assert_eq!(contacts, 1);
        }
    }
}

#[test]
fn the_step_respects_backpedalling_cover_and_footing() {
    for case in 0..5 {
        let mut layout = block(CLERK, 1.92);
        match case {
            0 => layout.blocks.push(terrain(0., 1., -0.89, 8., 2., 0.14)),
            1 => layout.yaw = std::f32::consts::PI,
            2 => {
                layout.blocks[0] = terrain(0., -0.5, 1.8, 8., 1., 4.);
                layout.blocks.push(terrain(0., -0.5, -3.4, 8., 1., 4.));
            }
            3 => layout.yaw = 0.6,
            _ => {}
        }
        let mut game = launch(layout);
        play(&mut game, 1, 0., SWING);
        let result = play(&mut game, 23, if case == 4 { -1. } else { 0. }, 0);
        let v = result.state.vital;
        assert_eq!(v.body, 0, "{case} {v:?}");
        assert_eq!(v.contact_serial, 1);
        assert!(result.state.grounded);
        if case == 2 {
            assert!(result.position.z > -0.01);
        } else if case == 4 {
            assert!(result.position.z > 0.5);
        } else {
            assert!(result.position.z > -0.17);
        }
    }
}

#[test]
fn a_full_release_can_cover_a_longer_gap_but_still_needs_contact() {
    for (range, hold, expected) in [(2.35, false, MISS), (2.35, true, HIT), (3.2, true, MISS)] {
        let mut game = launch(block(CLERK, range));
        play(&mut game, 1, 0., SWING);
        if hold {
            let prep = play(&mut game, 24, 0., HOLD);
            assert!(prep.position.z.abs() < 0.002);
        }
        let s = play(&mut game, 29, 0., 0);
        assert_eq!(s.state.vital.contact, expected);
        assert!(s.position.z > -0.84);
    }
}
