use super::*;
use shift::{BELFRY, CLAIM, CLINIC, EXCHANGE, FILM};
const USE: u32 = 4;
const BACK: u32 = 32;
const OTHER: u32 = 65536;
fn opening(id: i32, bits: u64, lock: u64) -> Sim {
    let mut layout = room();
    layout.progress = bits;
    layout.circuit = 48.999;
    layout.survival = true;
    layout.signals.push(Signal {
        number: id as u8,
        point: Vec3::new(0., 1.43, -1.31),
        requires: lock,
        frequency: 0,
    });
    let mut sim = launch(layout);
    play(&mut sim, 1, 0., USE);
    play(&mut sim, 21, 0., 0);
    sim
}
fn choose(g: &mut Sim, delta: i32) -> Walker {
    turn(g, delta);
    play(g, 1, 0., USE).state
}

#[test]
fn clinic_and_reel_reject_the_wrong_instant_and_settle_before_recording() {
    for (id, position) in [(CLINIC, 3), (FILM, 12)] {
        let mut g = opening(id, 0, 1 << 35);
        assert_eq!(view(&mut g).state.event, id + 128);
        assert_eq!(view(&mut g).state.panel.id, 0);
        let mut g = opening(id, 1 << 35, 1 << 35);
        let first = view(&mut g);
        assert_eq!(first.state.panel.id, id);
        let wrong = choose(&mut g, 1);
        assert!(wrong.panel.error > 0);
        assert!(wrong.vital.safe);
        let standing = play(&mut g, 120, 1., survivor::SWING);
        assert_eq!(standing.position, first.position);
        assert_eq!(standing.state.vital.swing_serial, 0);
        assert_eq!(standing.state.progress, 1 << 35);
        assert_eq!(choose(&mut g, position - 1).panel.accepted, 48);
        let mut copy = Sim::load::<BellBelow>(&g.save()).unwrap();
        for game in [&mut g, &mut copy] {
            // An accepted stamp can't be cancelled or recorded twice.
            let s = play(game, 48, 0., BACK).state;
            assert_eq!((s.event, s.panel.id, s.sequence), (id, 0, 1));
            assert_eq!(s.progress, 1 << 35 | 1 << id);
            let again = play(game, 1, 0., USE).state;
            assert_eq!((again.sequence, again.panel.id), (2, 0));
        }
        assert_eq!(g.hash(), copy.hash());
    }
}

#[test]
fn film_can_run_back_up_one_frame_and_cancel_without_a_stamp() {
    let mut g = opening(FILM, 0, 0);
    play(&mut g, 1, 0., OTHER);
    let frame = play(&mut g, 105, 0., 0).state.panel;
    assert!(frame.roll && frame.choice > 7);
    let stopped = play(&mut g, 1, 0., USE).state.panel;
    assert!(!stopped.roll && stopped.error == 0);
    turn(&mut g, -1);
    assert_eq!(view(&mut g).state.panel.choice, stopped.choice - 1);
    let left = play(&mut g, 1, 0., BACK).state;
    assert_eq!((left.panel.id, left.progress, left.event), (0, 0, -1));
}

#[test]
fn patch_cords_can_be_removed_and_reinserted() {
    let mask = 1 << CLINIC | 1 << FILM | 1 << CLAIM;
    let mut g = opening(EXCHANGE, mask ^ (1 << CLAIM), mask);
    assert_eq!(view(&mut g).state.event, EXCHANGE + 128);
    let mut g = opening(EXCHANGE, mask, mask);
    assert_eq!(choose(&mut g, 3).panel.plugs, [4, 0, 0]);
    let occupied = choose(&mut g, 0).panel;
    assert_eq!(occupied.plugs, [4, 0, 0]);
    assert_eq!(occupied.attached, 1);
    assert!(occupied.error > 0);
    assert_eq!(choose(&mut g, -3).panel.plugs, [4, 1, 0]);
    assert!(choose(&mut g, 5).panel.error > 0);
    let undone = play(&mut g, 1, 0., OTHER).state.panel;
    assert_eq!(undone.plugs, [4, 1, 0]);
    assert_eq!(choose(&mut g, 1).panel.plugs, [4, 1, 7]);
    assert_eq!(play(&mut g, 52, 0., 0).state.progress, mask | 1 << EXCHANGE);
}

#[test]
fn a_choice_is_confirmed_separately_and_the_intercepts_open_the_last_line() {
    for bits in [0, 1, 5, 13] {
        for n in 0..if bits == 13 { 3 } else { 2 } {
            let mut g = opening(BELFRY, bits, 0);
            let start = view(&mut g).state.panel;
            assert_eq!(start.size, if bits == 13 { 3 } else { 2 });
            assert!(choose(&mut g, n).panel.latch);
            turn(&mut g, -1);
            assert!(!view(&mut g).state.panel.latch);
            choose(&mut g, 1);
            play(&mut g, 1, 0., USE);
            let s = play(&mut g, 30, 0., 0).state;
            assert_eq!(s.event, 46 + n);
            assert_eq!(s.progress, bits | 1 << BELFRY | 1 << (46 + n));
            let replay = play(&mut g, 1, 0., USE).state;
            assert_eq!(replay.panel.id, BELFRY);
        }
    }
}

#[test]
fn forward_and_reverse_at_every_luggage_stop_including_the_wrap() {
    for sign in [-1, 1] {
        let mut g = opening(CLAIM, 0, 0);
        assert_eq!(view(&mut g).state.panel.choice, 9);
        for i in 1..=40 {
            turn(&mut g, sign);
            let start = play(&mut g, 23, 0., 0).state;
            assert!(start.line.speed.abs() > 0.81 && start.line.pitch.abs() > 0.05);
            assert!(!start.panel.still);
            let rest = play(&mut g, 94, 0., 0).state;
            let bag = (9_i32 - sign * i).rem_euclid(40);
            assert_eq!(rest.panel.choice, bag);
            assert!(rest.panel.still);
            assert!(rest.line.speed.abs() < 0.01);
            let at = rest.line.distance / 48.999 * 40. + bag as f32 - 9.;
            assert!((at - 40. * (at / 40.).round()).abs() < 0.003);
        }
    }
}

#[test]
fn brake_the_carousel_then_match_the_claim() {
    let mut g = opening(CLAIM, 0, 0);
    assert!(play(&mut g, 1, 0., USE).state.panel.error > 0);
    play(&mut g, 1, 0., OTHER);
    let mut copy = Sim::load::<BellBelow>(&g.save()).unwrap();
    for game in [&mut g, &mut copy] {
        let turn = play(game, 2543, 0., 0).state.line;
        assert!(turn.distance < 9. && turn.speed > 1.);
        let stop = play(game, 1, 0., USE).state;
        assert!(!stop.panel.roll && stop.panel.accepted == 0);
        let after = play(game, 136, 0., 0).state;
        assert!(after.panel.still);
        super::turn(game, after.panel.choice);
        let here = play(game, 1132, 0., 0).state;
        assert!(here.panel.still && here.panel.choice == 0);
        play(game, 1, 0., USE);
        let end = play(game, 1300, 0., 0).state;
        assert_eq!((end.progress, end.event), (1 << 27, 27));
        assert_eq!(
            (end.line.pitch, end.line.speed, end.line.rate),
            (0., 0., 0.)
        );
    }
    assert_eq!(g.hash(), copy.hash());
}

#[test]
fn a_postal_call_does_not_consume_the_first_message() {
    let letters = 7 << 32;
    for mask in [0, 1 << 35, letters, letters | 1 << 35] {
        let mut g = opening(35, mask, 0);
        let s = view(&mut g).state;
        let expected = if mask == 15 << 32 { 49 } else { 35 };
        assert_eq!(s.event, expected);
        assert_eq!(s.progress, mask | 1 << expected);
    }
}
