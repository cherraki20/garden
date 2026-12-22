declare const __PHOTOS__: string[], __SONGS__: string[]
export type Quality = 'low' | 'medium' | 'high'
export interface Photo {
  file: string
  turn?: number
  focus?: [number, number]
}
const name = 'Hind',
  nickname = 'Hanouda',
  author = 'Ismail',
  date = '2023-12-07'
const lang: string = 'en'
const day = new Date(date + 'T12:00:00').toLocaleDateString(lang, { dateStyle: 'long' })
const portrait: Photo = { file: 'portrait.jpg', focus: [0.65, 0.37] }
export const traceFinal = true
const final: Photo = { file: 'final.jpg', focus: [0.5, 0.32] }
// Quarter turns clockwise. Focus is measured in upright coordinates from the top left.
const settings: Record<string, Partial<Photo>> = {
  'photo-01.jpg': { turn: 1, focus: [0.48, 0.28] },
  'photo-02.jpg': { focus: [0.34, 0.26] },
  'photo-03.jpg': { turn: -1, focus: [0.51, 0.42] },
}
const memories: Photo[] = __PHOTOS__
  .filter((p) => /^photo-/i.test(p))
  .map((file) => ({ file, ...settings[file] }))
export const photos: Photo[] = [portrait, ...memories, final]
export const config = {
  name,
  nickname,
  author,
  date,
  day,
  lang,
  dir: 'ltr' as 'ltr' | 'rtl',
  intro: ['Some people change our lives', 'without ever realizing it…'],
  invite: 'Tap the screen, ' + nickname,
  captions: [
    'Through every line of code I’ve written…',
    'you’ve been my greatest inspiration.',
  ],
  memories: [
    'Every smile…',
    'Every glance…',
    'Every little moment…',
    'They’re all part of what makes me happy.',
  ],
  quote: [
    'If I could give you a flower for every time I think of you,',
    'you would have an endless garden.',
  ],
  letter: [
    'Hanoudati,',
    'If every thought of you turned into a flower, this garden would go on forever.',
    'You’ve held a special place in my heart since ' + day + '.',
    'So today, I made a little world just for you, one line of code at a time.',
    'A world where the flowers never fade.',
    'I love you.',
  ],
  secrets: [
    'If I could start all over,\nI’d still choose you.',
    'Meeting you was my favorite stroke of luck.',
    'Even silence feels sweet with you.',
  ],
  ui: {
    play: 'Resume',
    pause: 'Pause',
    replay: 'Replay',
    music: 'Music',
    letter: 'Read the letter',
    explore: 'Explore the garden',
    close: 'Close',
    hint: 'Tap a flower, plant a seed, or drag to explore.',
    motion: 'Reduce motion',
  },
  music: { file: 'golden-brown.mp3', volume: 0.48, offset: 0, loop: true },
  // Duration in seconds, mapped onto fixed animation beats by the director.
  timing: {
    portrait: 13,
    transform: 4,
    memory: 3,
    seeds: 3,
    growth: 7,
    flight: 7,
    sunset: 5,
    stars: 9,
    ending: 4,
  },
  quality: 'auto' as Quality | 'auto',
  flowers: 1,
  particles: 1,
  colors: ['#f74a85', '#ffa6be', '#fff7dd', '#bb1745', '#c49afc', '#ffca52', '#ff749c'],
}
export const song = __SONGS__.includes(config.music.file) ? '/music/' + config.music.file : null
export const count = photos.length - 1
