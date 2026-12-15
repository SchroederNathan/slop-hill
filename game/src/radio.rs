//! A receiver is part of the fixed-step simulation, including the time needed
//! for the squelch to open. Frequencies are integral tenths of a MHz.
use super::*;

const LOW: i32 = 870;
const HIGH: i32 = 1080;
const SETTLE: u32 = 48;

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Radio {
    // Zero means hands free. Otherwise one plus the signal number.
    pub active: u32,
    pub dial: i32,
    target: i32,
    locked: u32,
}

impl Radio {
    pub fn reception(&self) -> f32 {
        if self.active == 0 {
            return 0.;
        }
        let d = (self.target - self.dial).abs() as f32;
        // A weak broad carrier is audible before the fine tuning peak.
        (0.36 / (1. + d * d * 0.00034)) + (0.64 / (1. + d * d * 0.037))
    }
    pub fn hold(&self) -> f32 {
        self.locked as f32 / SETTLE as f32
    }
    fn tune(&mut self, cmd: Controls) -> Option<i32> {
        if cmd.buttons & 32 != 0 {
            *self = Self::default();
            return None;
        }
        self.dial = (self.dial + cmd.dial.clamp(-210, 210)).clamp(LOW, HIGH);
        if (self.dial - self.target).abs() <= 1 {
            self.locked += 1;
        } else {
            self.locked = 0;
        }
        if self.locked >= SETTLE {
            let received = self.active as i32 - 1;
            *self = Self::default();
            return Some(received);
        }
        None
    }
}

fn receive(s: &mut Walker, number: i32, ready: bool) {
    s.event = if ready { number } else { number + 128 };
    if ready {
        s.progress |= 1 << number;
    }
    s.sequence = s.sequence.wrapping_add(1);
}

pub fn operate(s: &mut Walker, cmd: Controls, district: &District, eye: Vec3) {
    s.horn_delay = s.horn_delay.saturating_sub(1);
    if s.panel.id != 0 {
        if let Some(id) = s.panel.advance(cmd) {
            if (46..=48).contains(&id) {
                s.progress |= 1 << shift::BELFRY;
            }
            receive(s, id, true);
        }
        return;
    }
    if s.recorder.mode != 0 {
        if s.recorder
            .advance(cmd, s.progress & (1 << recorder::UNIT) != 0)
        {
            receive(s, recorder::UNIT.into(), true);
        }
        return;
    }
    if s.radio.active != 0 {
        if let Some(number) = s.radio.tune(cmd) {
            receive(s, number, true);
        }
        return;
    }
    if cmd.buttons & 64 != 0 {
        if let Some(number) = photograph::expose(s, eye, district, cmd.dial) {
            receive(s, number, true);
        }
        return;
    }
    if cmd.buttons & 4 == 0 || s.focus < 0 || !s.grounded {
        return;
    }
    let Some(item) = district
        .signals
        .iter()
        .find(|i| i32::from(i.number) == s.focus)
    else {
        return;
    };
    let ready = s.progress & item.requires == item.requires;
    // The street phone carries the air post after all three letters.
    // Always answer the original call first, even if the player came
    // here by way of the postal round.
    const ADDRESSES: u64 = (1 << 32) | (1 << 33) | (1 << 34) | (1 << 35);
    if ready && item.number == 35 && s.progress & ADDRESSES == ADDRESSES {
        receive(s, 49, true);
        return;
    }
    if ready && item.number == recorder::UNIT {
        s.recorder = recorder::Recorder::begin();
        s.velocity = Vec3::ZERO;
        return;
    }
    // Examining the survey label raises the camera. Only the shutter
    // can record an exposure, and the subject need not be the label.
    if ready && district.tripods.iter().any(|m| m.number == item.number) {
        s.event = 64 + i32::from(item.number);
        s.sequence = s.sequence.wrapping_add(1);
        return;
    }
    if ready
        && shift::instrument(s.focus)
        && (s.progress & (1 << s.focus) == 0 || s.focus == shift::BELFRY)
    {
        s.panel = shift::Panel::begin(s.focus, s, district.circuit);
        s.velocity = Vec3::ZERO;
        return;
    }
    // The abandoned ship's horn works, though the port is empty.
    if item.number == 4 && ready {
        if s.horn_delay > 0 {
            return;
        }
        s.horn_delay = 146;
        s.event = 68;
        s.sequence = s.sequence.wrapping_add(1);
        return;
    }
    if ready && item.frequency != 0 && s.progress & (1 << item.number) == 0 {
        s.radio = Radio {
            active: u32::from(item.number) + 1,
            dial: if item.frequency > 964 { 903 } else { 995 },
            target: item.frequency,
            locked: 0,
        };
        s.velocity = Vec3::ZERO;
    } else {
        receive(s, s.focus, ready);
    }
}
