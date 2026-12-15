//! A goods line in West Shore's cold store. Distance, drive speed and the
//! inertial swing of the straps advance on the same clock as the walker.
use super::*;

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Line {
    pub distance: f32,
    pub speed: f32,
    pub pitch: f32,
    pub rate: f32,
}
impl Line {
    pub fn advance(&mut self, dt: f32, length: f32, target: f32) {
        if length <= 0. || (target == 0. && self.speed == 0. && self.pitch == 0. && self.rate == 0.)
        {
            return;
        }
        let change = (target - self.speed).clamp(-3.83 * dt, 3.83 * dt);
        self.distance = (self.distance + (self.speed + 0.5 * change) * dt).rem_euclid(length);
        self.speed += change;
        // Torque about the trolley from accelerating the attachment point,
        // opposed by gravity and friction at the sling.
        self.rate -= (9.81 * math::sin(self.pitch) * dt + change * math::cos(self.pitch)) / 0.91;
        self.rate *= 1. - 1.43 * dt;
        self.pitch += dt * self.rate;
        if change == 0. && self.pitch.abs() + self.rate.abs() < 0.00016 {
            self.pitch = 0.;
            self.rate = 0.;
        }
    }
}
