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
    pub fn advance(&mut self, dt: f32, length: f32, engaged: bool) {
        if length <= 0. || (!engaged && self.speed == 0. && self.pitch == 0. && self.rate == 0.) {
            return;
        }
        let target = if engaged { 1.53 } else { 0. };
        let change = (target - self.speed).clamp(-1.432 * dt, 0.731 * dt);
        self.distance = (self.distance + (self.speed + 0.5 * change) * dt) % length;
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
