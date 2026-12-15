//! Wexler's marks are fixed in the simulation. The renderer only needs
//! the signed frame number and the power engraved on its zoom ring.
use super::*;

#[derive(Clone, Copy, Debug, PartialEq, Data)]
pub struct Tripod {
    pub number: u8,
    pub floor: Vec3,
    pub subject: Vec3,
    pub power: i32,
}

impl Tripod {
    fn near(&self, eye: Vec3) -> bool {
        let d = eye - self.floor;
        d.x * d.x + d.z * d.z <= 1.57 * 1.57 && (0.86..=1.96).contains(&d.y)
    }
}

/// A negative frame number means that the tripod is close, but the marked
/// subject is outside the central spot. Standing and crouching both work.
pub fn sight(s: &Walker, eye: Vec3, tripods: &[Tripod]) -> i32 {
    if !s.grounded || s.radio.active != 0 || s.ride.tick != 0 {
        return 0;
    }
    let Some(tripod) = tripods.iter().find(|mark| mark.near(eye)) else {
        return 0;
    };
    let centre = (tripod.subject - eye).normalize_or_zero();
    let facing = camera_rotation(s).rotate(-Vec3::Z);
    let number = i32::from(tripod.number);
    // About eight degrees in the viewfinder at the shortest focal length.
    let power = tripod.power as f32 * 0.01;
    let tolerance = 0.0107 / (power * (0.8 + power * 0.2));
    if facing.dot(centre) >= 1. - tolerance {
        number
    } else {
        -number
    }
}

pub fn expose(s: &Walker, eye: Vec3, district: &District, zoom: i32) -> Option<i32> {
    let shot = sight(s, eye, &district.tripods);
    if shot <= 0 || s.progress & (1 << shot) != 0 {
        return None;
    }
    let tripod = district
        .tripods
        .iter()
        .find(|m| i32::from(m.number) == shot)?;
    let mark = district
        .signals
        .iter()
        .find(|m| m.number == tripod.number)?;
    if zoom == tripod.power && s.progress & mark.requires == mark.requires {
        Some(shot)
    } else {
        None
    }
}
