/* Everything you are likely to change lives here.
   yt = the YouTube id. The card previews films/<id>.mp4 silently; a click plays the full video from YouTube. */
window.SITE = {
  email: 'hemanth.vbk@gmail.com',
  phone: '9603953922',            // set to '' to hide it
  films: [
    { id: 'vmm',      yt: 'MrVbDzP1ZFo', title: 'The rise and fall of Vishal Mega Mart', note: 'Archive collage and miniature 3D sets for an eleven-minute business story.', tags: ['Documentary', '3D'] },
    { id: 'nepal',    yt: 'qnPowrlupto', title: 'Nepal floods 2.0', note: 'Footage, maps and depth titles for Sravani’s POV. More than 233,000 views.', tags: ['News'] },
    { id: 'india',    yt: 'IacK-9b0KxQ', title: 'The rise and fall of India’s AI dream', note: 'Paper, photographs and 3D type, with generated shots between his lines.', tags: ['Documentary', '3D', 'AI video'] },
    { id: 'brics',    yt: '_Jtb0vJMw7o', title: 'The rise of a BRICS currency', note: 'Flags, notes and maps keep a complex story moving. More than 44,000 views.', tags: ['News'] },
    { id: 'tvs',      yt: 'NHYmO60VfRs', title: 'The TVS family war', note: 'An evidence board of photographs, strings and documents.', tags: ['Documentary'] },
    { id: 'concrete', yt: 'TOvYIewNfqE', title: '3D concrete printing', note: 'Generated construction shots, labels and callouts.', tags: ['AI video'] }
  ],
  // order and names of the 3-second shots inside reel/reel.mp4
  reel: ['India’s AI dream', 'The rise of a BRICS currency', 'Waterlogging danger zones', 'Vishal Mega Mart', 'Construction rules', 'Land record mistakes', 'Nepal floods 2.0', 'The TVS family war'],
  shorts: [
    { id: 'vmm',   yt: 'szQMJhbodUE', title: 'Vishal Mart, the untold story' },
    { id: 'india', yt: '1A_-iL2zn4s', title: 'Can India build its own AI?' },
    { id: 'tvs',   yt: '4JCbsdZ5Uv4', title: 'The ₹1.8 lakh crore dispute' }
  ],
  tools: {
    'Adobe': ['Premiere Pro', 'After Effects', 'Photoshop'],
    'Short form': ['CapCut'],
    'AI': ['Claude Code', 'Grok', 'ChatGPT']
  }
};
