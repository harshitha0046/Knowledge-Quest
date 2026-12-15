const { db } = require('./db');

const CATEGORIES = [
  { name: 'General Knowledge', icon: '🧠', description: 'Trivia spanning world culture, records, and everyday marvels.' },
  { name: 'Science', icon: '🔬', description: 'Physics, chemistry, biology, and the laws of nature.' },
  { name: 'World Wars and Military History', icon: '⚔️', description: 'Key battles, strategies, and turning points in global conflicts.' },
  { name: 'Country Flags', icon: '🏳️', description: 'Identify nations through colors, emblems, and vexillology.' },
  { name: 'World Languages', icon: '🗣️', description: 'Scripts, linguistic families, and global communication.' },
  { name: 'Geography', icon: '🌍', description: 'Continents, capitals, mountain ranges, and waterways.' },
  { name: 'Technology and Inventions', icon: '💡', description: 'Breakthroughs from the printing press to modern computing.' },
  { name: 'Space and Astronomy', icon: '🪐', description: 'Planets, stars, galaxies, and human space exploration.' },
  { name: 'Ancient Civilizations', icon: '🏛️', description: 'Egypt, Mesopotamia, Rome, Greece, Indus Valley, and Maya.' },
  { name: 'Famous Personalities', icon: '👑', description: 'Leaders, scientists, artists, and thinkers who shaped history.' }
];

// Questions structured as: [categoryName, difficulty, question, [opt0, opt1, opt2, opt3], correctIndex, fact]
const QUESTIONS_DATA = [
  // 1. General Knowledge
  ['General Knowledge', 'Easy', 'Which is the largest ocean on Earth?', ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'], 2, 'The Pacific Ocean covers more than 60 million square miles—larger than all of Earth’s landmasses combined.'],
  ['General Knowledge', 'Easy', 'How many days are there in a standard leap year?', ['364', '365', '366', '367'], 2, 'Leap years add February 29 roughly every four years to keep our calendar aligned with Earth’s 365.2422-day orbit around the Sun.'],
  ['General Knowledge', 'Medium', 'Which currency is used in Japan?', ['Won', 'Yuan', 'Yen', 'Ringgit'], 2, 'The Japanese Yen was officially adopted in 1871 during the Meiji Restoration to modernize Japan’s economy.'],
  ['General Knowledge', 'Hard', 'What is the rarest blood type among humans?', ['O-Negative', 'AB-Negative', 'B-Negative', 'A-Negative'], 1, 'AB-Negative occurs in less than 1% of the global population, making it the rarest of the eight main blood types.'],

  // 2. Science
  ['Science', 'Easy', 'What is the chemical symbol for gold?', ['Go', 'Gd', 'Au', 'Ag'], 2, 'The symbol Au comes from "aurum," the Latin word for gold, meaning "shining dawn."'],
  ['Science', 'Easy', 'Which gas do plants primarily absorb from the atmosphere for photosynthesis?', ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'], 2, 'Plants convert carbon dioxide and water into glucose and oxygen using sunlight captured by chlorophyll.'],
  ['Science', 'Medium', 'What is the powerhouse of most eukaryotic cells?', ['Ribosome', 'Mitochondrion', 'Golgi Apparatus', 'Lysosome'], 1, 'Mitochondria generate most of a cell’s supply of adenosine triphosphate (ATP) and even possess their own circular DNA.'],
  ['Science', 'Hard', 'Which subatomic particle was discovered by James Chadwick in 1932?', ['Proton', 'Electron', 'Neutron', 'Positron'], 2, 'Because neutrons carry no electric charge, they can penetrate atomic nuclei easily, enabling nuclear fission research.'],

  // 3. World Wars and Military History
  ['World Wars and Military History', 'Easy', 'In which year did World War II end?', ['1943', '1944', '1945', '1946'], 2, 'World War II ended in 1945 following Germany’s surrender in May (V-E Day) and Japan’s formal surrender in September (V-J Day).'],
  ['World Wars and Military History', 'Easy', 'What was the name of the German cipher machine cracked by Allied codebreakers at Bletchley Park?', ['Colossus', 'Enigma', 'Lorenz', 'Typhoon'], 1, 'Polish mathematicians first broke early Enigma settings before sharing their work with Alan Turing and the Bletchley Park team.'],
  ['World Wars and Military History', 'Medium', 'Which 1942 battle is widely considered the turning point of World War II on the Eastern Front?', ['Battle of Kursk', 'Battle of Moscow', 'Battle of Stalingrad', 'Siege of Leningrad'], 2, 'The Battle of Stalingrad lasted over five months and resulted in nearly two million total casualties, halting Germany’s advance into the USSR.'],
  ['World Wars and Military History', 'Hard', 'Which ancient military treatise was written by Sun Tzu?', ['On War', 'The Art of War', 'Strategikon', 'The Prince'], 1, 'Written around the 5th century BCE, The Art of War emphasizes winning through strategy and deception rather than prolonged siege warfare.'],

  // 4. Country Flags
  ['Country Flags', 'Easy', 'Which country’s flag features a red maple leaf in the center?', ['Switzerland', 'Canada', 'Austria', 'Denmark'], 1, 'Canada adopted its iconic red-and-white maple leaf flag on February 15, 1965, replacing the Canadian Red Ensign.'],
  ['Country Flags', 'Easy', 'What is the only national flag in the world that is not rectangular or square?', ['Bhutan', 'Nepal', 'Vatican City', 'Sri Lanka'], 1, 'Nepal’s flag consists of two stacked crimson pennants symbolizing the Himalayas and the two major religions, Hinduism and Buddhism.'],
  ['Country Flags', 'Medium', 'Which nation’s flag depicts an eagle perched on a cactus eating a serpent?', ['Peru', 'Mexico', 'Colombia', 'Guatemala'], 1, 'This emblem illustrates the Aztec legend of the founding of Tenochtitlan (modern-day Mexico City) on Lake Texcoco.'],
  ['Country Flags', 'Hard', 'Which country’s flag is the only national flag to display a modern firearm (an AK-47)?', ['Angola', 'Mozambique', 'Zimbabwe', 'Eswatini'], 1, 'Adopted in 1983, Mozambique’s flag includes a book for education, a hoe for agriculture, and a rifle for defense and vigilance.'],

  // 5. World Languages
  ['World Languages', 'Easy', 'Which language has the largest number of native speakers worldwide?', ['English', 'Spanish', 'Mandarin Chinese', 'Hindi'], 2, 'Over 900 million people speak Mandarin Chinese as their first language, primarily across China, Taiwan, and Singapore.'],
  ['World Languages', 'Easy', 'What writing system is used for the Russian language?', ['Latin', 'Cyrillic', 'Greek', 'Arabic'], 1, 'The Cyrillic script was developed in the First Bulgarian Empire in the 9th century and named after Saint Cyril.'],
  ['World Languages', 'Medium', 'Which European language is considered a "language isolate" with no known living linguistic relatives?', ['Finnish', 'Hungarian', 'Basque', 'Estonian'], 2, 'Spoken in the western Pyrenees of Spain and France, Basque (Euskara) predates the arrival of Indo-European languages in Europe.'],
  ['World Languages', 'Hard', 'How many official languages are recognized by the United Nations?', ['4', '5', '6', '8'], 2, 'The six official UN languages are Arabic, Chinese, English, French, Russian, and Spanish.'],

  // 6. Geography
  ['Geography', 'Easy', 'Which is the longest river in Africa?', ['Congo River', 'Niger River', 'Nile River', 'Zambezi River'], 2, 'Stretching about 6,650 km (4,130 miles), the Nile flows northward through eleven countries into the Mediterranean Sea.'],
  ['Geography', 'Easy', 'What is the capital city of Australia?', ['Sydney', 'Melbourne', 'Canberra', 'Perth'], 2, 'Canberra was purpose-built as Australia’s capital in 1913 as a compromise between rivals Sydney and Melbourne.'],
  ['Geography', 'Medium', 'Which desert is the largest hot desert in the world?', ['Gobi Desert', 'Arabian Desert', 'Sahara Desert', 'Kalahari Desert'], 2, 'The Sahara spans roughly 9.2 million square kilometers across North Africa—nearly the size of the United States.'],
  ['Geography', 'Hard', 'Which strait separates Asia from North America at their closest point?', ['Strait of Malacca', 'Bering Strait', 'Strait of Hormuz', 'Davis Strait'], 1, 'At its narrowest point, the Bering Strait between Russia and Alaska is only about 82 kilometers (51 miles) wide.'],

  // 7. Technology and Inventions
  ['Technology and Inventions', 'Easy', 'Who is credited with inventing the World Wide Web in 1989?', ['Bill Gates', 'Tim Berners-Lee', 'Vint Cerf', 'Steve Jobs'], 1, 'Tim Berners-Lee invented HTTP, HTML, and the first web browser while working at CERN in Switzerland.'],
  ['Technology and Inventions', 'Easy', 'What does "CPU" stand for in computing?', ['Central Processing Unit', 'Computer Personal Unit', 'Core Program Utility', 'Central Power Unit'], 0, 'The CPU executes instructions from software programs by performing basic arithmetic, logic, control, and input/output operations.'],
  ['Technology and Inventions', 'Medium', 'Who invented the movable-type printing press in Europe around 1440?', ['Leonardo da Vinci', 'Johannes Gutenberg', 'Galileo Galilei', 'Nikola Tesla'], 1, 'Gutenberg’s printing press sparked a communication revolution in Europe, dramatically lowering the cost of books.'],
  ['Technology and Inventions', 'Hard', 'Who is widely recognized as the world’s first computer programmer for her work on Charles Babbage’s Analytical Engine?', ['Grace Hopper', 'Ada Lovelace', 'Margaret Hamilton', 'Hedy Lamarr'], 1, 'In 1843, Ada Lovelace published an algorithm intended to be carried out by the Analytical Engine to compute Bernoulli numbers.'],

  // 8. Space and Astronomy
  ['Space and Astronomy', 'Easy', 'Which planet in our solar system is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Mercury'], 1, 'Mars gets its reddish appearance from iron oxide (rust) prevalent on its rocky surface.'],
  ['Space and Astronomy', 'Easy', 'What is the name of the galaxy that contains our Solar System?', ['Andromeda', 'Triangulum', 'Milky Way', 'Sombrero'], 2, 'The Milky Way is a barred spiral galaxy containing an estimated 100 to 400 billion stars.'],
  ['Space and Astronomy', 'Medium', 'Which planet has the most extensive ring system in our solar system?', ['Uranus', 'Neptune', 'Saturn', 'Jupiter'], 2, 'Saturn’s rings are composed almost entirely of water ice particles ranging in size from tiny grains to house-sized boulders.'],
  ['Space and Astronomy', 'Hard', 'What is the boundary around a black hole beyond which nothing, not even light, can escape?', ['Photon Sphere', 'Event Horizon', 'Singularity', 'Schwarzschild Radius'], 1, 'Once matter or radiation crosses the event horizon, all future paths lead inward toward the black hole’s center.'],

  // 9. Ancient Civilizations
  ['Ancient Civilizations', 'Easy', 'Along which river did the ancient Egyptian civilization flourish?', ['Tigris', 'Euphrates', 'Nile', 'Indus'], 2, 'Predictable annual flooding of the Nile deposited rich black silt, enabling productive agriculture in the middle of the desert.'],
  ['Ancient Civilizations', 'Easy', 'In which modern-day country are the ruins of Machu Picchu located?', ['Chile', 'Peru', 'Bolivia', 'Ecuador'], 1, 'Built in the 15th century at 2,430 meters above sea level, Machu Picchu was a royal estate for the Inca emperor Pachacuti.'],
  ['Ancient Civilizations', 'Medium', 'What was the wedge-shaped writing system invented by the ancient Sumerians of Mesopotamia?', ['Hieroglyphics', 'Cuneiform', 'Linear B', 'Sanskrit'], 1, 'Sumerians pressed reed styluses into wet clay tablets around 3200 BCE to record trade, laws, and epic literature like Gilgamesh.'],
  ['Ancient Civilizations', 'Hard', 'Which ancient Roman structure features the world’s largest unreinforced concrete dome?', ['The Colosseum', 'The Pantheon', 'Baths of Caracalla', 'Circus Maximus'], 1, 'Completed under Emperor Hadrian around 125 CE, the Pantheon’s dome has stood intact for nearly 1,900 years.'],

  // 10. Famous Personalities
  ['Famous Personalities', 'Easy', 'Who painted the Mona Lisa?', ['Vincent van Gogh', 'Pablo Picasso', 'Leonardo da Vinci', 'Michelangelo'], 2, 'Leonardo da Vinci began painting the Mona Lisa in Florence around 1503 and kept it with him until his death in France.'],
  ['Famous Personalities', 'Easy', 'Which physicist developed the theory of general relativity?', ['Isaac Newton', 'Albert Einstein', 'Niels Bohr', 'Stephen Hawking'], 1, 'Einstein published his general theory of relativity in 1915, describing gravity as the curvature of spacetime caused by mass and energy.'],
  ['Famous Personalities', 'Medium', 'Who was the first woman to win a Nobel Prize, and the only person to win in two different sciences?', ['Rosalind Franklin', 'Marie Curie', 'Dorothy Hodgkin', 'Lise Meitner'], 1, 'Marie Curie won the Nobel Prize in Physics in 1903 and the Nobel Prize in Chemistry in 1911 for her pioneering work on radioactivity.'],
  ['Famous Personalities', 'Hard', 'Which South African leader spent 27 years in prison before becoming the country’s first Black president in 1994?', ['Desmond Tutu', 'Nelson Mandela', 'Oliver Tambo', 'Steve Biko'], 1, 'Nelson Mandela was awarded the Nobel Peace Prize in 1993 for leading the peaceful transition away from apartheid.']
];

async function seedDatabase() {
  const existing = await db.getAsync('SELECT COUNT(*) as count FROM categories');
  if (existing && existing.count > 0) {
    return;
  }

  console.log('Seeding initial categories and questions...');
  const categoryMap = {};

  for (const cat of CATEGORIES) {
    const result = await db.runAsync(
      'INSERT INTO categories (name, icon, description) VALUES (?, ?, ?)',
      [cat.name, cat.icon, cat.description]
    );
    categoryMap[cat.name] = result.lastID;
  }

  for (const q of QUESTIONS_DATA) {
    const [catName, difficulty, questionText, options, correctIndex, fact] = q;
    const categoryId = categoryMap[catName];
    await db.runAsync(
      `INSERT INTO questions (category_id, difficulty, question_text, options_json, correct_index, fact)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [categoryId, difficulty, questionText, JSON.stringify(options), correctIndex, fact]
    );
  }

  console.log('Database seeded successfully with 10 categories and 40 questions!');
}

module.exports = { seedDatabase };