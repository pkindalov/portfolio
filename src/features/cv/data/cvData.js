export const cvEntries = [
  {
    id: 'eksoft',
    type: 'experience',
    title: 'Full Stack Developer',
    organization: 'EKSOFT LTD',
    location: 'Sofia / Yambol',
    period: 'Oct 2020 – Feb 2025',
    summary: 'Full Stack Developer and QA Analyst for Bulgaria\'s largest insurance brokerage ERP.',
    highlights: [
      'Full Stack Developer and QA Analyst for a major ERP solution used by Bulgaria\'s largest insurance brokerage.',
      'Built and maintained RESTful APIs, PHP backend systems, and MySQL databases.',
      'Integrated React and Vue.js modules for modern interface requirements.',
    ],
    projects: [
      {
        name: 'Insurance Business System',
        description: 'Implemented new document generation libraries, improved security systems, developed insurance calculators, and automated internal business orders.',
      },
      {
        name: 'Log Management System',
        description: 'Built a structured system to organize, tag, and analyze application logs for improved debugging.',
      },
      {
        name: 'User Switching Module',
        description: 'Created an admin tool to assume user identities for permission and feature verification.',
      },
    ],
    tags: [
      { name: 'PHP',          tag: 'PHP'          },
      { name: 'JavaScript',   tag: 'JavaScript'   },
      { name: 'MySQL',        tag: 'MySQL'         },
      { name: 'RESTful APIs', tag: null            },
      { name: 'React',        tag: 'React'         },
      { name: 'Vue.js',       tag: 'VueJS'         },
      { name: 'CSS',          tag: 'CSS'           },
    ],
  },
  {
    id: 'videnov',
    type: 'experience',
    title: 'Junior Web Developer',
    organization: 'VIDENOV GROUP',
    location: 'Yambol, Bulgaria',
    period: 'Mar 2019 – Oct 2020',
    summary: 'Designed and implemented front-end and back-end modules for internal ERP systems.',
    highlights: [
      'Designed and implemented front-end and back-end modules for internal ERP systems.',
      'Provided critical database support and conducted robust functionality testing.',
    ],
    projects: [],
    tags: [
      { name: 'HTML',       tag: 'HTML'       },
      { name: 'CSS',        tag: 'CSS'        },
      { name: 'JavaScript', tag: 'JavaScript' },
      { name: 'PHP',        tag: 'PHP'        },
      { name: 'MySQL',      tag: 'MySQL'      },
    ],
  },
  {
    id: 'software-university',
    type: 'education',
    title: "Bachelor's Degree",
    organization: 'Software University',
    location: 'Bulgaria',
    period: 'May 2016 – Sep 2018',
    summary: 'Software engineering degree with a practical focus on web development and software architecture.',
    highlights: [
      'Practical focus on web development, databases, and software architecture.',
      'Built multiple full-stack projects throughout the program.',
    ],
    projects: [],
    tags: [
      { name: 'Software Engineering', tag: null },
      { name: 'Web Development',      tag: null },
    ],
  },
  {
    id: 'js-diploma',
    type: 'certification',
    title: 'JavaScript Developer Diploma',
    organization: 'SoftUni',
    location: 'Online',
    period: '2018',
    summary: 'Professional certification covering modern JavaScript development patterns.',
    highlights: [
      'Comprehensive JavaScript curriculum covering ES6+, async programming, and modern patterns.',
      'Practical projects demonstrating DOM manipulation, event handling, and AJAX.',
    ],
    projects: [],
    tags: [
      { name: 'JavaScript', tag: 'JavaScript' },
      { name: 'ES6+',       tag: null         },
      { name: 'Async',      tag: null         },
      { name: 'DOM',        tag: null         },
    ],
  },
  {
    id: 'ts-cert',
    type: 'certification',
    title: 'TypeScript Certification',
    organization: 'SoftUni',
    location: 'Online',
    period: '2019',
    summary: 'Advanced TypeScript type system and integration with modern frameworks.',
    highlights: [
      'Advanced TypeScript type system including generics, decorators, and utility types.',
      'Integration patterns with modern frameworks and build tooling.',
    ],
    projects: [],
    tags: [
      { name: 'TypeScript',  tag: 'TypeScript' },
      { name: 'Generics',    tag: null         },
      { name: 'Decorators',  tag: null         },
      { name: 'Type System', tag: null         },
    ],
  },
];

export const skillGroups = [
  {
    category: 'Frontend',
    items: [
      { name: 'JavaScript',  tag: 'JavaScript'  },
      { name: 'TypeScript',  tag: 'TypeScript'  },
      { name: 'Vue.js',      tag: 'VueJS'        },
      { name: 'React',       tag: 'React'        },
      { name: 'HTML5',       tag: 'HTML'         },
      { name: 'CSS3',        tag: 'CSS'          },
      { name: 'Bootstrap',   tag: 'Bootstrap'    },
    ],
  },
  {
    category: 'Backend',
    items: [
      { name: 'PHP',          tag: 'PHP'    },
      { name: 'Ruby on Rails',tag: null     },
      { name: 'MySQL',        tag: 'MySQL'  },
      { name: 'RESTful APIs', tag: null     },
      { name: 'AJAX',         tag: null     },
    ],
  },
  {
    category: 'Tools',
    items: [
      { name: 'Git',    tag: null     },
      { name: 'jQuery', tag: 'jQuery' },
    ],
  },
];

export const typeConfig = {
  experience: { label: 'Experience', color: '#0ea5e9' },
  education: { label: 'Education', color: '#8b5cf6' },
  certification: { label: 'Certification', color: '#f59e0b' },
};

export const cvSections = [
  { type: 'experience', label: 'Experience' },
  { type: 'education', label: 'Education' },
  { type: 'certification', label: 'Certifications' },
];
