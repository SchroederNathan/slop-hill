//! North Channel M-4. The transport, key edges and the five recovered
//! sounds advance at the simulation rate, independent of audio or rendering.
use super::*;

pub const UNIT: u8 = 44;
pub const CALLS: [u8; 5] = [1, 3, 2, 1, 3];
pub const LISTEN: u8 = 1;
pub const REPLY: u8 = 2;
pub const REWIND: u8 = 3;
pub const TAIL: u8 = 4;
const LEADER: u16 = 34;
const INTERVAL: u16 = 51;
const LAST: u16 = LEADER + CALLS.len() as u16 * INTERVAL;

#[derive(Clone, Copy, Default, Debug, PartialEq, Data)]
pub struct Recorder {
    pub mode: u8,
    pub ticks: u16,
    pub matched: u8,
    pub key: u8,
    pub age: u16,
    pub edge: u16,
}

impl Recorder {
    pub fn begin() -> Self {
        Self {
            mode: LISTEN,
            ..Self::default()
        }
    }

    fn cue(&mut self, key: u8) {
        self.key = key;
        self.age = 0;
        self.edge = self.edge.wrapping_add(1);
    }

    pub fn snapshot(self) -> [f32; 7] {
        [
            self.mode as f32,
            self.ticks as f32,
            self.matched as f32,
            self.key as f32,
            self.age as f32,
            self.edge as f32,
            if self.mode == LISTEN {
                self.ticks.saturating_sub(LEADER).min(LAST - LEADER) as f32 / INTERVAL as f32
            } else {
                0.
            },
        ]
    }

    /// Return true only when the end of a reconstructed tape crosses
    /// the playback head. Revisiting a saved tape plays it straight through.
    pub fn advance(&mut self, cmd: Controls, restored: bool) -> bool {
        self.ticks = self.ticks.saturating_add(1);
        self.age = self.age.saturating_add(1);
        if self.mode == TAIL {
            if self.ticks >= 34 || cmd.buttons & 32 != 0 {
                *self = Self::default();
                return true;
            }
            return false;
        }
        if cmd.buttons & 32 != 0 {
            *self = Self::default();
            return false;
        }
        let key = if cmd.buttons & 128 != 0 { cmd.dial } else { 0 };
        if key == 4 && self.mode != REWIND {
            self.mode = REWIND;
            self.ticks = 0;
            self.matched = 0;
            self.key = 0;
            return false;
        }
        match self.mode {
            LISTEN if self.ticks >= LAST => {
                self.key = 0;
                self.mode = if restored { TAIL } else { REPLY };
                self.ticks = 0;
            }
            LISTEN if self.ticks >= LEADER => {
                let t = self.ticks - LEADER;
                if t.is_multiple_of(INTERVAL) {
                    self.cue(CALLS[(t / INTERVAL) as usize]);
                }
            }
            REPLY if (1..=3).contains(&key) => {
                let note = key as u8;
                self.cue(note);
                if CALLS[self.matched as usize] != note {
                    self.mode = REWIND;
                    self.ticks = 0;
                } else {
                    self.matched += 1;
                    if self.matched as usize == CALLS.len() {
                        self.mode = TAIL;
                        self.ticks = 0;
                    }
                }
            }
            REWIND if self.ticks >= 51 => {
                let edge = self.edge;
                *self = Self::begin();
                self.edge = edge;
            }
            _ => {}
        }
        false
    }
}
