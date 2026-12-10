/* All copy and media live here. Paths are local URLs, for example:
   { src: "/static/media/photo.jpg", alt: "A picnic in the park", caption: "That afternoon", placeholder: "sunset" }
   { src: "", alt: "A quiet morning", caption: "Slow mornings", placeholder: "window" }
   { src: "", alt: "A field of flowers", caption: "Growing together", placeholder: "flowers" }
   Leave src blank for original procedural artwork. Leave audio blank for synthesized audio.
   Place your own files under static/media/ and refer to them with /static/media/ paths.
   Supplied tracks are served locally from audio/ via /audio/.
   Supplied original photographs are served locally from pics/ via /photos/. */
const monthAudio = [
    'BacktoDecember.mp3',
    'GuiltyasSin.mp3',
    'Robbers.mp3',
    'Isimo.mp3',
    'Alchemy.mp3',
    'ItsNotLivingifitsnotwithyou.mp3',
    'Mastermind.mp3',
    'goodluckbabe.mp3',
    'IknewitIknewyou.mp3',
    'AllTooWell.mp3',
    'ThatssoTrue.mp3',
    'IsitoverNow.mp3',
].map((name) => `/audio/${name}`);
// Photo allocation is reversible: natural WhatsApp export filename order, with
// byte-identical duplicates omitted. No capture-date EXIF was present; these
// groups describe gallery ordering, not verified dates of the photographs.
// Keep the original files in pics/. The first seven chapters receive five
// distinct photographs each, and the last five receive four each.
const photoGroups = [
    [
        "WhatsApp Image 2026-12-10 at 18.01.47.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.47 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.47 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.47 (3).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.48.jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.01.48 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.49.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.49 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.50.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.51.jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.01.51 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.51 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.51 (3).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.52.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.52 (1).jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.01.52 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.53.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.53 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.54.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.54 (1).jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.01.54 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.55.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.55 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.55 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.56.jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.01.57.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.57 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.58.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.58 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.58 (2).jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.01.59.jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.59 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.01.59 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.00.jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.00 (1).jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.02.01.jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.01 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.01 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.02.jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.02.02 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.02 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.02 (3).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.03.jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.02.03 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.04.jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.04 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.04 (2).jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.02.05.jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.05 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.05 (2).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.06.jpeg"
    ],
    [
        "WhatsApp Image 2026-12-10 at 18.02.06 (1).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.06 (3).jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.07.jpeg",
        "WhatsApp Image 2026-12-10 at 18.02.07 (2).jpeg"
    ]
];

const chapters = [
    [
        'december-2025',
        'December 2025',
        'When I look back, this is where our little world began.',
        'winter',
        ['Where it began', 'Worth looking back for', 'As I remember it'],
        [
            'I didn’t know then how much the smallest things would mean.',
            'Looking back, I’m most grateful I got to share it with you.',
        ],
    ],
    [
        'january-2026',
        'January 2026',
        'A blank page, and I’d already imagined you on it.',
        'dawn',
        [
            'A fresh page for us',
            'A thought I kept close',
            'Just as I pictured it',
        ],
        [
            'Here’s to the ordinary days ahead and all the magic I imagined in them.',
            'The best part was getting to share the real days with you.',
        ],
    ],
    [
        'february-2026',
        'February 2026',
        'Even the smallest moments this month lit up like scenes worth replaying.',
        'rose',
        ['A little closer', 'The scene I’d save', 'Freeze it here'],
        [
            'Some of those scenes still give me the feeling of coming home.',
            'Every scene was better with you in it.',
        ],
    ],
    [
        'march-2026',
        'March 2026',
        'For the days we grew into ourselves a little more.',
        'flowers',
        ['Coming into bloom', 'A day worth carrying', 'Us, right here'],
        [
            'We found colour in the everyday, in places we might have walked past.',
            'I’m glad we got to do a little of our growing together.',
        ],
    ],
    [
        'april-2026',
        'April 2026',
        'For the detours that turned out better than the plan.',
        'rain',
        ['The skies cleared', 'A small win to keep', 'The moment it clicked'],
        [
            'I’d take the long way with you again. Look where it brought us.',
            'The best part was having you beside me when it all came together.',
        ],
    ],
    [
        'may-2026',
        'May 2026',
        'A little sunshine I still want to keep long after the day goes quiet.',
        'sunset',
        [
            'Our golden hours',
            'A little glow to keep',
            'Just this much sunlight',
        ],
        [
            'I keep that feeling close. It brightens the quieter days.',
            'Those hours were as bright as they were because I shared them with you.',
        ],
    ],
    [
        'june-2026',
        'June 2026',
        'Summer had barely begun, and I was already hoping for more days with you.',
        'sea',
        [
            'Blue skies ahead',
            'A day worth pencilling in',
            'Right where I hoped to be',
        ],
        [
            'If I could plan it over, I’d leave extra time for days like these.',
            'However the days fell into place, sharing them with you was what I’d hoped for.',
        ],
    ],
    [
        'july-2026',
        'July 2026',
        'Here are the warmest moments, the ones I’ll happily admit I miss.',
        'sun',
        ['Summer in full voice', 'Too bright to forget', 'Just that warm'],
        [
            'I’d save a little of that sunlight for a day that needs it.',
            'I can say it plainly. Sharing those days with you was the best part.',
        ],
    ],
    [
        'august-2026',
        'August 2026',
        'For the turns we never planned, and how easy it felt to take them with you.',
        'hills',
        [
            'Somewhere new, together',
            'One we’ll tell again',
            'The way it felt then',
        ],
        [
            'The stories I love retelling are the ones we both get to tell.',
            'You were the familiar part of somewhere new, and my favourite part of it.',
        ],
    ],
    [
        'september-2026',
        'September 2026',
        'There was a softer kind of beauty in the details I still remember.',
        'leaves',
        [
            'The first hint of autumn',
            'One detail that stayed',
            'Exactly this quiet',
        ],
        [
            'Even the quiet pauses stayed with me. They meant as much as anything.',
            'What I remember most is that you were there to share the quiet.',
        ],
    ],
    [
        'october-2026',
        'October 2026',
        'A few scraps of a very good story, the kind that gets funnier in the retelling.',
        'moon',
        [
            'After dark, still laughing',
            'A detail I’d retell',
            'That’s how I remember it',
        ],
        [
            'You make the world feel warmer, even when I take it a little too seriously.',
            'The best part was having you there to laugh through it with me.',
        ],
    ],
    [
        'november-2026',
        'November 2026',
        'A year almost behind us, and so many moments I’d still take with me.',
        'stars',
        [
            'Still a little light',
            'Something to carry forward',
            'Leave this page open',
        ],
        [
            'The calendar is almost out of pages. I still think we’re at the beginning.',
            'Looking back, what I want more of is the time we spent together.',
        ],
    ],
];
export const siteContent = {
    title: 'A year in orbit',
    description: 'A little universe of memories, made for you.',
    entry: {
        heading: 'A year<br>in orbit.',
        body: 'Twelve chapters. A thousand little moments I keep coming back to, because I spent them with you.',
        holdLabel: 'Begin Exploring',
        holdHint: 'Press and hold for 3 seconds to enter',
    },
    hub: {
        heading: 'The memory<br>index.',
        body: 'The year went by too fast. Scroll through it and choose a month to revisit.',
        exitLabel: 'Take me back',
    },
    months: chapters.map(([slug, label, intro, art, captions, notes], i) => ({
        slug,
        label,
        heading: label,
        intro,
        notes,
        photos: photoGroups[i].map((name, index) => ({
            src: `/photos/${encodeURIComponent(name)}`,
            alt: `Supplied photograph ${photoGroups.slice(0, i).reduce((sum, group) => sum + group.length, 0) + index + 1}, gallery image ${index + 1} of ${photoGroups[i].length}`,
            caption: captions[index] || `Another memory to keep · ${index + 1}`,
            placeholder: chapters[(i + (index % 3) * 4) % 12][3],
        })),
        audio: monthAudio[i],
    })),
    finale: {
        heading: 'Before you go.',
        hint: 'Scroll slowly to open your note',
        letter: [
            'To you,',
            'Before the night goes quiet, I wanted to leave you these few memories. They remind me how much joy you bring into the world.',
            'Thank you for every laugh, every conversation, and the ordinary days I still think about long after they’ve passed.',
            'Happy birthday. I hope the year ahead brings you as much light as you’ve given so freely to the people around you.',
        ],
        audio: '/audio/MerryChristmaspleasedontcall.mp3',
    },
    audio: {
        entry: '/audio/AboutYou.mp3',
        hub: '/audio/August.mp3',
        farewell: '',
    },
    labels: {
        mute: 'Mute audio',
        unmute: 'Unmute audio',
        returnToSpine: 'Return to Spine',
        closePhoto: 'Close photo',
        inspectPhoto: 'View photo.',
        photo: 'Photo',
        finalePlaying: 'The letter is burning away.',
        finaleAudioBlocked: 'Tap or press a key to start the ending audio.',
        monthNavigation: 'Memory chapters',
        hubScroll: 'Scroll through the months',
        finaleScroll: 'Scroll to unroll the letter',
        letterScroll: 'Birthday letter',
    },
    copy: {
        wordmark: 'A year in orbit',
        years: '2025–2026',
        archive: 'An archive of us',
        memoryIndex: 'The memory index',
        selectedMemory: 'Selected memory',
        scrollToTravel: 'Scroll to revisit ↓',
        letterHeading: 'One last note for you',
        signature: 'With love, always.',
        sound: 'Sound',
    },
};
