//! A ride is deterministic fixed-step motion in a suspended seat. The capsule
//! leaves the platform only while attached and is restored to the exact point
//! where the player boarded. The view remains freely steerable.
use super::*;
use std::f32::consts::{PI, TAU};

pub const TRIP: u32 = 48 * 60;
const FADE: u32 = 18;

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Wheel {
    pub hub: Vec3,
    pub yaw: f32,
    pub radius: f32,
    pub drop: f32,
}

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Ride {
    pub tick: u32,
    dock: Vec3,
    skip: u32,
}

impl Ride {
    pub fn board(dock: Vec3) -> Self {
        Self {
            tick: 1,
            dock,
            skip: 0,
        }
    }

    pub fn status(&self) -> f32 {
        if self.skip == 0 {
            self.tick as f32 / 60.
        } else {
            -(self.skip as f32) / FADE as f32
        }
    }

    // Integrate two raised-cosine ramps around a stretch of constant speed.
    pub fn angle(&self) -> f32 {
        let t = (self.tick as f32 / 60. - 2.).clamp(0., 44.);
        let u = t.min(44. - t);
        let ramp = if u < 6. {
            u * 0.5 - 3. / PI * math::sin(u * PI / 6.)
        } else {
            u - 3.
        };
        let phase = if t < 22. { ramp } else { 38. - ramp };
        TAU * phase / 38.
    }

    fn position(&self, wheel: Wheel) -> Vec3 {
        let t = self.tick.min(TRIP - self.tick) as f32;
        let k = (t / 91.).min(1.);
        let w = (3. - 2. * k) * k * k;
        let (sin, cos) = math::sin_cos(self.angle());
        let seat = Vec3::new(
            wheel.radius * sin,
            -wheel.radius * cos - wheel.drop + CENTRE - 0.201,
            0.,
        );
        let here = wheel.hub + Quat::from_axis_angle(Vec3::Y, wheel.yaw).rotate(seat);
        self.dock + (here - self.dock) * w + Vec3::Y * (0.174 * math::sin(PI * w))
    }
}

pub(super) fn advance(
    w: &mut World,
    e: Entity,
    s: &mut Walker,
    wheel: Wheel,
    cmd: Controls,
) -> Vec3 {
    let ride = &mut s.ride;
    // Fade out for a skip. Never travel at fast-forward speed at height.
    if ride.skip > 0 || (cmd.buttons & 4 != 0 && ride.tick > 38 && ride.tick < TRIP - 100) {
        ride.skip += 1;
        if ride.skip == FADE {
            ride.tick = TRIP - 89;
        }
        if ride.skip == FADE * 2 {
            ride.skip = 0;
        }
    }
    ride.tick += 1;
    s.crouch *= 0.905;
    s.speed = 0.;
    s.breath *= 0.973;
    s.bob *= 0.78;
    s.velocity = Vec3::ZERO;
    s.impact = 0.;
    s.grounded = ride.tick >= TRIP;
    s.focus = -1;
    let position = if s.grounded {
        let landing = ride.dock;
        *ride = Ride::default();
        landing
    } else {
        ride.position(wheel)
    };
    w.require_mut::<Transform>(e).0.translation = position;
    position
}
