//! Movement costs and the contact clock. A strike and its recovery are
//! measured in ticks. Input can arrive between any two displayed frames.
use super::*;

pub const SWING: u32 = 256;
pub const GUARD: u32 = 512;
pub const CHECK: u32 = 1024;
pub const HOLD: u32 = 2048;
pub const GENTLE: u32 = 4096;
pub const SEVERE: u32 = 8192;
pub const QUIET: u32 = 16384;
pub const SHELTER: u32 = 32768;
pub const CONTACT: u32 = 16;
pub const DURATION: u32 = 34;
const WIND: u32 = 7;
const HOLD_LIMIT: u32 = 25;

pub const EMPTY: u32 = 0;
pub const GLANCE: u32 = 1;
pub const HIT: u32 = 2;
pub const DROP: u32 = 3;
pub const WALL: u32 = 4;
pub const MISS: u32 = 5;
pub const TIRED: u32 = 6;

#[derive(Clone, Copy, Default, Debug, Data, PartialEq)]
pub struct Vital {
    pub health: f32,
    pub energy: f32,
    pub delay: u32,
    pub protected: u32,
    pub strain: bool,
    pub lift: u32,
    pub strike: u32,
    pub hold: u32,
    pub ready: f32,
    pub guard: f32,
    pub braced: u32,
    pub inspect: f32,
    pub hand: f32,
    pub force: f32,
    pub reach: f32,
    pub approach: f32,
    pub tilt: f32,
    pub contact: u32,
    pub contact_serial: u32,
    pub swing_serial: u32,
    pub shock: u32,
    pub push: Vec3,
    pub source: f32,
    pub impact: u32,
    pub impact_serial: u32,
    pub pause: u32,
    pub buffer: u32,
    pub death: u32,
    pub danger: f32,
    pub safe: bool,
    pub quiet: bool,
    pub pace: f32,
    pub fatigue: f32,
    pub damage: f32,
    pub body: u32,
    pub soft: bool,
    pub severe: bool,
}

pub fn flat(p: Vec3) -> Vec3 {
    Vec3::new(p.x, 0., p.z)
}

pub fn toward(a: f32, b: f32, delta: f32) -> f32 {
    a + (b - a).clamp(-delta, delta)
}

impl Vital {
    pub fn new(health: f32, mercy: u32) -> Self {
        Self {
            health: if health > 0. {
                health.clamp(1., 100.)
            } else {
                100.
            },
            energy: 100.,
            hand: 1.,
            protected: mercy,
            reach: 1.,
            pace: 1.,
            ..Self::default()
        }
    }

    fn spend(&mut self, cost: f32, delay: u32) {
        self.energy = (self.energy - cost).max(0.);
        self.delay = self.delay.max(delay);
        if self.energy < 0.5 {
            self.strain = true;
        }
    }

    pub fn prepare(&mut self, cmd: &mut Controls, speed: f32, grounded: bool, secure: bool) {
        let b = cmd.buttons;
        self.safe = secure || b & SHELTER != 0;
        self.quiet = b & QUIET != 0;
        self.soft = b & GENTLE != 0;
        self.severe = b & SEVERE != 0;
        if self.health <= 0. {
            self.death = (self.death + 1).min(3600);
            self.pace = 0.;
            self.ready = 0.;
            self.strike = 0;
            self.guard = 0.;
            self.push = Vec3::ZERO;
            *cmd = Controls::default();
            return;
        }
        if b & SWING != 0 && !self.quiet {
            self.buffer = 11;
        }
        if self.pause > 0 {
            self.pause -= 1;
            self.pace = 0.;
            cmd.buttons &= !3;
            return;
        }
        self.delay = self.delay.saturating_sub(1);
        self.protected = self.protected.saturating_sub(1);
        self.lift = self.lift.saturating_sub(1);
        if self.shock > 0 {
            self.shock = if self.shock < 36 { self.shock + 1 } else { 0 };
        }
        if self.safe {
            self.danger = 0.;
            self.health = (self.health + 0.193).min(100.);
        }
        if self.strike > 0 {
            if self.strike == WIND && b & HOLD != 0 && self.hold < HOLD_LIMIT {
                self.hold += 1;
                self.force = self.hold as f32 / HOLD_LIMIT as f32;
                self.spend(0.384, 37);
            } else {
                self.strike += 1;
                if self.strike > DURATION {
                    self.strike = 0;
                }
            }
        }
        let locked = self.shock > 0 && self.shock < 10 && self.impact >= 3;
        if self.buffer > 0 && self.strike == 0 && !locked && !self.quiet {
            self.buffer = 0;
            if self.energy < 16. || self.strain {
                self.result(TIRED, 1., 0);
            } else {
                self.strike = 1;
                self.spend(if self.soft { 13. } else { 18. }, 43);
                self.hand = -self.hand;
                self.hold = 0;
                self.force = 0.;
                self.contact = EMPTY;
                self.swing_serial += 1;
                self.lift = 128;
                self.reach = 1.;
                self.body = 0;
            }
        }
        self.buffer = self.buffer.saturating_sub(1);
        let guard = b & GUARD != 0 && !self.quiet && self.strike == 0 && !self.strain && !locked;
        self.braced = if guard {
            (self.braced + 1).min(1024)
        } else {
            0
        };
        self.guard = toward(
            self.guard,
            f32::from(guard),
            if guard { 0.149 } else { 0.113 },
        );
        let checking = b & CHECK != 0 && !guard && self.strike == 0 && !self.quiet;
        self.inspect = toward(
            self.inspect,
            f32::from(checking),
            if checking { 0.034 } else { 0.068 },
        );
        let raised = guard || self.lift > 0 || self.danger > 0.713;
        self.ready = toward(
            self.ready,
            f32::from(raised && !self.quiet && !checking),
            if self.strike != 0 {
                0.158
            } else if raised {
                0.073
            } else {
                0.042
            },
        );
        let exerting = guard || checking || self.strike != 0 || self.strain;
        if exerting || locked || self.quiet {
            cmd.buttons &= !3;
        }
        if self.quiet {
            self.lift = 0;
            self.buffer = 0;
        }
        let sprint = cmd.buttons & 17 == 1
            && grounded
            && speed > 3.
            && cmd.forward * cmd.forward + cmd.right * cmd.right > 0.05;
        if sprint {
            self.spend(if self.soft { 0.138 } else { 0.217 }, 31);
        }
        if grounded && cmd.buttons & 2 != 0 {
            if self.energy >= 12. {
                self.spend(12., 31)
            } else {
                cmd.buttons &= !2
            }
        }
        if self.delay == 0 && self.strike == 0 {
            let rate = if self.safe {
                0.98
            } else if guard {
                0.126
            } else if self.soft {
                0.519
            } else {
                0.392
            };
            self.energy = (self.energy + rate).min(100.);
        }
        if self.energy >= 24. {
            self.strain = false;
        }
        let task = 1. - self.guard * 0.47 - self.inspect * 0.463;
        self.pace = if locked {
            0.29
        } else if self.strike > 0 {
            0.71
        } else {
            task.max(0.349)
        };
        self.push *= 0.829;
        self.fatigue += ((1. - self.energy * 0.01) - self.fatigue) * 0.046;
    }

    pub fn lunge(&self, forward: f32, grounded: bool) -> f32 {
        if !grounded || forward < -0.12 || self.contact != EMPTY || self.pause != 0 {
            return 0.;
        }
        if self.approach > 0. && (WIND + 1..=CONTACT + 2).contains(&self.strike) {
            // A planted step is part of the release. Closing the gap with the
            // capsule keeps the reach of the visible glove anatomical.
            let t = (self.strike - WIND) as f32 / (CONTACT + 3 - WIND) as f32;
            let speed = (5.21 + 1.22 * self.force) * math::sin(t * std::f32::consts::PI);
            return speed.min((self.approach - 0.99).max(0.) * 39.);
        }
        // A swing at empty space keeps its small weight transfer.
        if (10..=17).contains(&self.strike) {
            let t = (self.strike - 10) as f32 / 8.;
            (1.82 + 0.86 * self.force) * math::sin(t * std::f32::consts::PI)
        } else {
            0.
        }
    }

    pub fn result(&mut self, code: u32, reach: f32, id: u32) {
        self.contact = code;
        self.contact_serial += 1;
        self.reach = reach;
        self.body = id;
        if matches!(code, GLANCE | HIT | DROP | WALL) {
            self.pause = if code == GLANCE {
                1
            } else if self.force > 0.62 {
                4
            } else {
                2
            };
        }
    }

    pub fn receiving(&mut self, source: Vec3, yaw: f32, force: f32) -> u32 {
        if self.health <= 0. || self.safe || self.protected != 0 {
            return 0;
        }
        let forward = Quat::from_axis_angle(Vec3::Y, yaw).rotate(-Vec3::Z);
        let aligned = forward.dot(source) > 0.32;
        let ready = aligned && self.guard > 0.496 && self.energy > 9.;
        let timed = ready && (4..=15).contains(&self.braced);
        let factor = if timed {
            0.
        } else if ready {
            0.164
        } else {
            1.
        };
        self.damage = force
            * factor
            * if self.soft {
                0.431
            } else if self.severe {
                1.286
            } else {
                1.
            };
        self.health = (self.health - self.damage).max(if self.soft { 1. } else { 0. });
        self.impact = if timed {
            1
        } else if ready {
            2
        } else {
            3
        };
        self.source = source.dot(Vec3::new(forward.z, 0., -forward.x));
        self.impact_serial += 1;
        self.shock = 1;
        self.protected = if ready {
            20
        } else if self.soft {
            110
        } else {
            64
        };
        self.lift = 109;
        self.push = -source
            * if timed {
                0.47
            } else if ready {
                1.68
            } else {
                3.32
            };
        if ready {
            self.spend(if timed { 5. } else { 16. }, 38);
        } else if self.strike > 0 && self.strike < CONTACT - 1 {
            self.strike = 0;
            self.buffer = 0;
        }
        self.impact
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn drive(v: &mut Vital, buttons: u32) {
        v.prepare(
            &mut Controls {
                buttons,
                ..Default::default()
            },
            0.,
            true,
            false,
        );
    }
    #[test]
    fn alternating_taps_queue_only_near_recovery() {
        let mut v = Vital::new(100., 0);
        drive(&mut v, SWING);
        assert_eq!(v.hand, -1.);
        for i in 2..=DURATION {
            drive(
                &mut v,
                if i == 2 || i == DURATION - 4 {
                    SWING
                } else {
                    0
                },
            );
            assert_eq!(v.strike, i);
        }
        drive(&mut v, 0);
        assert_eq!((v.strike, v.hand, v.swing_serial), (1, 1., 2));
    }
    #[test]
    fn a_held_swing_is_slower_and_costs_energy_but_cannot_stick() {
        let mut v = Vital::new(100., 0);
        drive(&mut v, SWING | HOLD);
        for _ in 1..CONTACT + HOLD_LIMIT {
            drive(&mut v, HOLD);
        }
        assert_eq!((v.strike, v.force), (CONTACT, 1.));
        assert!(v.energy < 73.);
        v.result(HIT, 0.661, 17);
        for _ in 0..4 {
            drive(&mut v, HOLD);
            assert_eq!(v.strike, CONTACT);
        }
        for _ in 0..120 {
            drive(&mut v, HOLD);
        }
        assert_eq!((v.strike, v.energy), (0, 100.));
    }
    #[test]
    fn a_timed_brace_uses_the_contact_direction() {
        for (n, source, expected) in [
            (1, -Vec3::Z, 3),
            (6, -Vec3::Z, 1),
            (17, -Vec3::Z, 2),
            (6, Vec3::Z, 3),
        ] {
            let mut v = Vital::new(100., 0);
            for _ in 0..n {
                drive(&mut v, GUARD);
            }
            assert_eq!(v.receiving(source, 0., 30.), expected);
            assert_eq!(v.receiving(source, 0., 30.), 0);
            let damage = 100. - v.health;
            assert_eq!(damage == 0., expected == 1);
            assert_eq!(damage == 30., expected == 3);
        }
    }
    #[test]
    fn exhaustion_sets_a_recovery_floor() {
        let mut v = Vital::new(100., 0);
        for _ in 0..480 {
            v.prepare(
                &mut Controls {
                    buttons: 1,
                    forward: 1.,
                    ..Default::default()
                },
                5.,
                true,
                false,
            );
        }
        assert!(v.strain);
        drive(&mut v, SWING);
        assert_eq!((v.strike, v.contact), (0, TIRED));
        for _ in 0..120 {
            drive(&mut v, 0);
        }
        drive(&mut v, SWING);
        assert_eq!(v.strike, 1);
    }
    #[test]
    fn shelter_and_story_mode_prevent_a_death_loop() {
        let mut v = Vital::new(2., 0);
        drive(&mut v, GENTLE);
        v.receiving(Vec3::Z, 0., 40.);
        assert_eq!(v.health, 1.);
        for _ in 0..240 {
            drive(&mut v, SHELTER);
        }
        assert!(v.health > 40.);
        assert_eq!(v.receiving(Vec3::Z, 0., 80.), 0);
        drive(&mut v, 0);
        v.receiving(Vec3::Z, 0., 80.);
        drive(&mut v, SWING);
        assert_eq!((v.health, v.death, v.strike), (0., 1, 0));
    }
}
