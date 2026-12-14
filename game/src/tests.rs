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
    let mut loaded = Sim::load::<LowWater>(&game.save()).unwrap();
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
    });
    let game = &mut launch(layout.clone());
    assert_eq!(play(game, 1, 0., 4).state.focus, -1);
    layout.blocks.truncate(1);
    let p = play(&mut launch(layout.clone()), 1, 0., 4);
    assert_eq!((p.state.event, p.state.progress), (35, 0));
    layout.progress = 1;
    let q = play(&mut launch(layout), 1, 0., 4);
    assert_eq!((q.state.event, q.state.progress), (3, 9));
}
