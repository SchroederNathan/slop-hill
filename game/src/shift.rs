//! Instruments on the final night return. Their controls, errors, interlocks
//! and moving mechanisms run at the same fixed rate as street encounters.
use super::*;

pub const CLINIC: i32 = 1;
pub const FILM: i32 = 14;
pub const EXCHANGE: i32 = 15;
pub const BELFRY: i32 = 26;
pub const CLAIM: i32 = 27;
const INTERCEPTS: u64 = 1 | (1 << 2) | (1 << 3);
const PATCH: [i32; 3] = [4, 1, 7];
const USE: u32 = 4;
const CANCEL: u32 = 32;
const OTHER: u32 = 65536;
const COUNT: f32 = 40.;
const INDEX: i32 = 9;
const ENDING: i32 = 46;

// `choice` is the zero-based position of the bed, celluloid frame,
// jack or bag. `position` carries the fractional mechanical travel.
#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Panel {
    pub id: i32,
    pub choice: i32,
    pub age: u32,
    pub moves: u32,
    pub error: u32,
    pub accepted: u32,
    pub attached: u32,
    pub plugs: [i32; 3],
    pub position: f32,
    pub roll: bool,
    pub latch: bool,
    pub still: bool,
    pub size: i32,
    pub intent: i32,
}

pub fn instrument(id: i32) -> bool {
    matches!(id, CLINIC | FILM | CLAIM | EXCHANGE | BELFRY)
}

fn cart(line: &conveyor::Line, length: f32) -> f32 {
    let bags = line.distance * COUNT / length.max(1.);
    (INDEX as f32 - bags).rem_euclid(COUNT)
}

fn nearest(t: f32) -> i32 {
    ((t + 0.5) as i32).rem_euclid(COUNT as i32)
}

impl Panel {
    pub fn begin(id: i32, s: &Walker, length: f32) -> Self {
        let third = s.progress & INTERCEPTS == INTERCEPTS;
        let size = match id {
            CLINIC => 6,
            FILM => 21,
            CLAIM => COUNT as i32,
            EXCHANGE => 8,
            BELFRY => {
                if third {
                    3
                } else {
                    2
                }
            }
            _ => unreachable!(),
        };
        let position = if id == CLAIM {
            cart(&s.line, length)
        } else {
            0.
        };
        Self {
            id,
            choice: nearest(position),
            position,
            size,
            still: true,
            ..Self::default()
        }
    }

    pub fn snapshot(&self) -> [f32; 16] {
        [
            self.id as f32,
            self.choice as f32,
            self.age as f32 / 60.,
            self.moves as f32,
            self.error as f32 / 60.,
            self.accepted as f32 / 60.,
            self.attached as f32,
            self.plugs[0] as f32,
            self.plugs[1] as f32,
            self.plugs[2] as f32,
            self.position,
            f32::from(self.roll),
            f32::from(self.latch),
            f32::from(self.still),
            self.size as f32,
            self.intent as f32,
        ]
    }
    fn reject(&mut self) {
        self.error = 159;
        self.moves += 1;
    }
    fn accept(&mut self) {
        self.accepted = if self.id == BELFRY { 29 } else { 48 };
        self.roll = false;
        self.error = 0;
        self.moves += 1;
    }
    fn undo(&mut self) {
        if self.attached > 0 {
            self.attached -= 1;
            let plug = &mut self.plugs[self.attached as usize];
            self.choice = *plug - 1;
            *plug = 0;
            self.error = 0;
            self.moves += 1;
        }
    }
    fn press(&mut self) {
        match self.id {
            CLINIC if self.choice == PATCH[0] - 1 => self.accept(),
            FILM if self.choice == 12 => self.accept(),
            CLAIM if self.choice == 0 => self.accept(),
            EXCHANGE => {
                let plug = self.choice + 1;
                if self.attached == 3 {
                    self.undo();
                    return;
                }
                // A jack has only one sleeve. Keep the next cord parked
                // until the player picks an unoccupied socket.
                if self.plugs.contains(&plug) {
                    self.reject();
                    return;
                }
                self.plugs[self.attached as usize] = plug;
                self.attached += 1;
                self.moves += 1;
                self.error = 0;
                if self.attached == 3 {
                    if self.plugs == PATCH {
                        self.accept();
                    } else {
                        self.reject();
                    }
                }
            }
            BELFRY if !self.latch => {
                self.latch = true;
                self.moves += 1;
            }
            BELFRY => self.accept(),
            _ => self.reject(),
        }
    }
    // Positive input advances the carousel, bringing successively lower
    // claim numbers beneath the inspection lamp. Wrap across the seam.
    fn move_by(&mut self, steps: i32) {
        self.error = 0;
        self.latch = false;
        self.moves += 1;
        self.roll = false;
        self.intent = steps.signum();
        let delta = if self.id == CLAIM { -steps } else { steps };
        self.choice = (self.choice + delta).rem_euclid(self.size);
    }
    pub fn advance(&mut self, cmd: Controls) -> Option<i32> {
        self.age = self.age.saturating_add(1);
        self.error = self.error.saturating_sub(1);
        if self.accepted > 0 {
            self.accepted -= 1;
            if self.accepted == 0 {
                let event = if self.id == BELFRY {
                    ENDING + self.choice
                } else {
                    self.id
                };
                *self = Self::default();
                return Some(event);
            }
            return None;
        }
        if cmd.buttons & CANCEL != 0 {
            *self = Self::default();
            return None;
        }
        let dial = cmd.dial.clamp(-40, 40);
        if dial != 0 {
            self.move_by(dial);
        }
        if cmd.buttons & OTHER != 0 {
            match self.id {
                EXCHANGE => self.undo(),
                CLAIM | FILM => {
                    self.moves += 1;
                    self.roll = !self.roll;
                    self.error = 0;
                }
                BELFRY => self.latch = false,
                _ => {}
            }
        }
        if self.id == FILM && self.roll && self.age.is_multiple_of(10) {
            self.choice = (self.choice + 1) % self.size;
            self.moves += 1;
        }
        if self.id != CLAIM {
            self.position = survivor::toward(self.position, self.choice as f32, 0.139);
            self.still = (self.position - self.choice as f32).abs() < 0.01;
        }
        if cmd.buttons & USE != 0 {
            if self.roll {
                self.roll = false;
                self.moves += 1;
            } else if dial == 0 && self.age >= 12 && (self.id != CLAIM || self.still) {
                self.press();
            }
        }
        None
    }
    pub fn conveyor(&mut self, line: &mut conveyor::Line, dt: f32, length: f32) {
        if self.id != CLAIM || length <= 0. {
            line.advance(dt, length, 0.);
            return;
        }
        let pos = cart(line, length);
        let spacing = length / COUNT;
        let delta = (pos - self.choice as f32 + COUNT * 0.5).rem_euclid(COUNT) - COUNT * 0.5;
        let target = if self.roll {
            1.29
        } else {
            // A single detent is a physical travel, even when we turn
            // backwards. Use a stopping-distance bound to avoid overshoot.
            let gap = delta * spacing;
            let max = math::sqrt(2. * 2.79 * gap.abs()).min(2.531);
            (gap * 13.).clamp(-max, max)
        };
        if !self.roll && delta.abs() < 0.002 && line.speed.abs() < 0.041 {
            line.distance = ((INDEX - self.choice).rem_euclid(COUNT as i32) as f32) * spacing;
            line.speed = 0.;
        }
        line.advance(dt, length, target);
        self.position = cart(line, length);
        if self.roll {
            let here = nearest(self.position);
            if self.choice != here {
                self.moves += 1;
                self.choice = here;
            }
        }
        self.still = !self.roll && delta.abs() < 0.014 && line.speed.abs() < 0.137;
    }
}
