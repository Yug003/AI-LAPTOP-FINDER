// Pre-stored explanations for laptop specifications
// Optimized for quick tooltips without AI calls for common terms

export const specTooltips: Record<string, string> = {
  // CPU Terms
  'Apple M2': 'Apple\'s advanced chip offering excellent performance and battery life. Great for everyday tasks, video editing, and software development.',
  'Apple M3': 'Latest Apple chip with even better performance than M2. Ideal for demanding creative work and professional tasks.',
  'Intel i7-1360P': 'Modern Intel processor perfect for office work, multitasking, and moderate performance needs.',
  'Intel i7-1355U': 'Energy-efficient Intel chip designed for laptops. Good for students and light productivity work.',
  'Intel i7-1365U': 'Powerful Intel processor balancing performance and battery life. Great for professionals.',
  'Intel i5-13420H': 'Mid-range Intel processor designed for gaming and performance. Good value for budget-conscious gamers.',
  'Intel i7-13700H': 'High-performance Intel chip. Excellent for gaming, video editing, and creative work.',
  'Intel i7-13620H': 'Fast Intel processor for demanding tasks. Great for gaming and professional applications.',
  'AMD Ryzen 7 7840HS': 'Advanced AMD processor with great performance. Ideal for gaming and content creation.',
  'Ryzen 9 7940HS': 'Top-tier AMD chip with exceptional performance. Best for demanding games and professional work.',
  'Intel i7-1265U': 'Previous generation Intel processor. Still capable for office work and productivity.',
  
  // RAM
  '8GB': '8GB RAM is good for basic tasks like web browsing, office work, and casual use. May struggle with heavy multitasking.',
  '16GB': '16GB RAM is excellent for most users. Great for multitasking, gaming, and content creation. Recommended for most modern laptops.',
  
  // Storage
  '256GB SSD': '256GB is modest storage. Good for basic files and a few programs. You\'ll likely need external storage for large files.',
  '512GB SSD': '512GB offers reasonable storage space. Good for most users with moderate file collections and programs.',
  '1TB SSD': '1TB provides plenty of space for games, large files, and programs. Ideal for power users and gamers.',
  
  // GPU Terms
  'Integrated': 'Built-in graphics are fine for everyday tasks and casual use. Not suitable for gaming or 3D work.',
  'Intel Iris Xe': 'Intel integrated graphics. Good for general use and light photo editing, but not for serious gaming.',
  'RTX 3050': 'Budget gaming graphics card. Good for casual gaming at medium settings. Popular choice for budget gamers.',
  'RTX 4060': 'Mid-range gaming GPU. Excellent for modern games at good settings. Great balance of performance and price.',
  'RTX 4070': 'High-end gaming graphics card. Capable of running the latest games at high settings smoothly.',
  
  // Display Sizes
  '13.5"': 'Compact 13.5-inch screen. Great for portability and travel.',
  '13.6"': 'Compact and lightweight 13.6-inch display. Excellent for students and travelers.',
  '14"': 'Versatile 14-inch screen. Good balance of portability and screen space.',
  '14.5"': 'Slightly larger 14.5-inch display. More workspace while still being portable.',
  '15.6"': 'Popular 15.6-inch size. Standard for gaming laptops, offering good screen real estate.',
  '16"': 'Large 16-inch display. Great for productivity and entertainment, but less portable.',
  '13.4"': 'Compact 13.4-inch screen. Ultra-portable for frequent travelers.',
  
  // Battery Life
  '6 hours': 'Shorter battery life. Fine if you stay near a power outlet. Typical for powerful gaming laptops.',
  '7 hours': 'Moderate battery life. Usually enough for half a day of use. Common in budget gaming laptops.',
  '8 hours': 'Good battery life for a full work or school day. Suits most users.',
  '9 hours': 'Excellent battery life. Comfortable for extended use without charging.',
  '10 hours': 'Great battery life for all-day productivity and entertainment.',
  '11 hours': 'Very long battery life. Ideal for travel and long work sessions.',
  '12 hours': 'Exceptional battery life. Perfect for professionals who work on the go.',
  '13 hours': 'Outstanding battery life. Excellent for travel and extended use.',
  '14 hours': 'Exceptional battery life. Among the best in the market.',
  '15 hours': 'Premium battery life. Industry-leading endurance.',
  '18 hours': 'Ultra-long battery life. Apple\'s leading technology for all-day use.',
  '20 hours': 'Maximum battery life available. Unmatched by most competitors.',
  
  // General Terms
  'RAM': 'Random Access Memory: temporary storage your laptop uses for active programs. More RAM = better multitasking.',
  'SSD': 'Solid State Drive: fast storage technology. Much faster than old hard drives. Your laptop boots and loads programs quickly.',
  'CPU': 'Central Processing Unit: the brain of your computer. Determines overall performance for all tasks.',
  'GPU': 'Graphics Processing Unit: handles video and 3D graphics. Critical for gaming and video editing.',
  'Battery': 'How long your laptop can run without being plugged in. Higher hours = better portability.',
  'Display': 'Screen size measured diagonally. Larger = more workspace, but heavier laptop.',
}

// Function to get tooltip for any spec term
export function getTooltip(term: string): string {
  // Try exact match first
  if (specTooltips[term]) {
    return specTooltips[term]
  }
  
  // Try partial matches for common patterns
  const lowerTerm = term.toLowerCase()
  
  if (lowerTerm.includes('apple m')) return specTooltips['Apple M2']
  if (lowerTerm.includes('intel i7')) return specTooltips['Intel i7-1360P']
  if (lowerTerm.includes('intel i5')) return specTooltips['Intel i5-13420H']
  if (lowerTerm.includes('ryzen')) return specTooltips['AMD Ryzen 7 7840HS']
  if (lowerTerm.includes('rtx 4070')) return specTooltips['RTX 4070']
  if (lowerTerm.includes('rtx 4060')) return specTooltips['RTX 4060']
  if (lowerTerm.includes('rtx 3050')) return specTooltips['RTX 3050']
  if (lowerTerm.includes('integrated')) return specTooltips['Integrated']
  if (lowerTerm.includes('1tb')) return specTooltips['1TB SSD']
  if (lowerTerm.includes('512gb')) return specTooltips['512GB SSD']
  if (lowerTerm.includes('256gb')) return specTooltips['256GB SSD']
  if (lowerTerm.includes('16gb')) return specTooltips['16GB']
  if (lowerTerm.includes('8gb')) return specTooltips['8GB']
  
  // Default explanation
  return 'Click to learn more about this specification.'
}

