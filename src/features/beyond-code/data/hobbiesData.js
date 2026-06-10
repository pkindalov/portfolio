import tournamentImg from '@/assets/images/golyam-interes-osporvani-machove-belyazaha-turnira-tenis-masa-yambol.jpg';

export default  {
    'table-tennis': [
        {
            src: tournamentImg,
            alt: 'Yambol Table Tennis Tournament 2025'
        },
    ],
    'digital-art': [
        {
            src: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_1.jpeg',
            alt: 'Digital Art Creation Process'
        },
        {
            src: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_2.jpeg',
            alt: 'Digital Art Workspace'
        },
        {
            src: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_3.jpeg',
            alt: 'Digital Artist Setup'
        }
    ],
    'photography': [
        {
            src: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/photography_1.jpeg',
            alt: 'Nature Photography'
        },
        {
            src: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/photography_2.jpeg',
            alt: 'Landscape Photography'
        }
    ],
    'reading': [
        {
            src: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/reading_1.jpeg',
            alt: 'Reading Corner'
        },
        {
            src: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/reading_2.jpeg',
            alt: 'Book Collection'
        }
    ]
};

export const cardsData = [
    {
        key: 'photography',
        title: 'Photography',
        img: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/photography_1.jpeg',
        skill: 'Intermediate',
        started: 2013,
        // description: `Photography allows me to capture the beauty of everyday moments...`,
        description: `My journey with photography began in 2013. I specialize in landscapes, nature, and macro photography,
    and have a growing collection of stock images on Shutterstock.
    I enjoy working with both a traditional camera and a smartphone to capture different moods and details.
    Over the years, photography has become my way of observing the world more closely — finding beauty in small moments, textures, and light.`,
        tags: ['Nature', 'Landscape', 'Macro', 'Animals'],
        achievements: [
            // { title: 'Local Photo Contest Winner', date: '2024' },
            // { title: 'Photography Exhibition', date: '2023' }
        ],
        // gallery: 2,
        links: [{ label: 'Shutterstok', href: 'https://www.shutterstock.com/g/r3v3nan7', external: true },
            { label: 'DeviantArt', href: 'https://www.deviantart.com/th3r3v3nan7', external: true }]
    },
    {
        key: 'table-tennis',
        title: 'Table Tennis',
        img: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/table_tennis_1.jpeg',
        skill: 'Beginner',
        started: 2023,
        // description: `Photography allows me to capture the beauty of everyday moments...`,
        description: `My passion for table tennis began in somewhere in the summer of 2023 when I was on walk in my hometown city park. Then I saw a lot of people
 getting really fun practicing that sport and I got curious. I tried and this has grown into a serious pursuit. I love the fast-paced nature of the game and
the mental strategy involved.`,
        tags: ['Sport', 'Competition', 'Strategy', 'Fitness'],
        achievements: [
            {
                title: 'Yambol Table Tennis Tournament Participant',
                date: '28.12.2025',
                detail: {
                    images: [{ src: tournamentImg, alt: 'Yambol Table Tennis Tournament 2025' }],
                    videoUrl: '/videos/tournament-table-tennis-yambol-2025.mp4',
                    links: [{ label: 'Full Article', href: 'https://radio999bg.com/yambol/golyam-interes-osporvani-machove-belyazaha-turnira-tenis-masa-yambol', external: true }]
                }
            }
        ],
        gallery: 1,
        links: []
    },
    {
        key: 'digital-art',
        title: 'Digital Art Creation',
        img: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_1.jpeg',
        skill: '',
        started: 2020,
        // description: `Photography allows me to capture the beauty of everyday moments...`,
        description: `In 2024 when I used DeviantArt to show my photographs, I saw something new called DreamUp.
I was curious to understand what this is and I understood that it is an AI image generation tool that creates art from text prompts
using technology like Stable Diffusion. Following my curiosity, I decided to try it and later I was also curious to try other AI for
generating images. From that moment, I tried to use different AI tools to play with them and to create different art styled images
although recently I mostly create a funny and cute animals and sometimes fantasy or conceptual art.`,
        tags: ['Digital Art', 'Creativity', 'DeviantArt', 'Illustration', 'Design'],
        achievements: [
            { title: '2 images picked for Daily Deviations', date: '2024' },
            { title: '840+ Watchers Milestone', date: '2025' }
        ],
        // gallery: 2,
        links: []
    },
];

export const hobbyTitles = {
    'table-tennis': 'Table Tennis',
    'digital-art': 'Digital Art Creation',
    'photography': 'Photography',
    'reading': 'Reading & Literature'
};

export const dailyDeviationsData = [
    {
        title: 'Highland Offering',
        url: 'https://www.deviantart.com/th3r3v3nan7/art/Highland-Offering-1278336780',
        localImage: '/daily-deviations/highland-offering.jpg',
    },
    {
        title: "Mouse's Magical Strawberry Surprise",
        url: 'https://www.deviantart.com/th3r3v3nan7/art/Mouse-s-Magical-Strawberry-Surprise-1218174029',
        localImage: '/daily-deviations/mouses-magical-strawberry-surprise.jpg',
    },
    {
        title: 'Frosted Dawn',
        url: 'https://www.deviantart.com/th3r3v3nan7/art/Frosted-Dawn-1146181666',
        localImage: '/daily-deviations/frosted-dawn.jpg',
    },
];

export const demoArtworks = [
    {
        title: "Digital Fantasy Portrait",
        date: "2024-01-15",
        image: "https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_1.jpeg",
        link: "https://www.deviantart.com/th3r3v3nan7"
    },
    {
        title: "Character Design Study",
        date: "2024-01-10",
        image: "https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_2.jpeg",
        link: "https://www.deviantart.com/th3r3v3nan7"
    },
    {
        title: "Digital Workspace Setup",
        date: "2024-01-05",
        image: "https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_3.jpeg",
        link: "https://www.deviantart.com/th3r3v3nan7"
    }
];