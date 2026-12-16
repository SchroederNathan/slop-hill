import {mailSamples} from './mail-sounds.js'
import {eddies} from './hydrophone.js'
import {radial} from './radial.js'
import {exhale} from './offshore.js'
import {call} from './calls.js'
import {roomResponse} from './response.js'

// Synthesize the long effects while the main thread builds the streets.
// Only the user gesture opens an audio device. Transfer the waveforms
// directly and leave the audio graph and its clock on the main thread.
const mail=mailSamples(),water=eddies(),engine=radial()
const air=[exhale(false),exhale(true)]
const calls=[1,2,3].map(key=>call(key)).concat([1,2,3].map(key=>call(key,true)))
const tails={44100:roomResponse(44100),48000:roomResponse(48000)}
const data=[...Object.values(mail),water,engine,...air,...calls,...tails[44100],...tails[48000]]
self.postMessage({mail,water,engine,air,calls,tails},data.map(a=>a.buffer))
self.close()
