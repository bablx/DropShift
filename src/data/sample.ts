// Everything in this file is made up. It is only used by the clickable sample app.
import type { Gig, Person } from '../lib/types.ts';

export const SKILLS = [
  'Shop helper', 'Tailoring', 'Painting', 'Wiring', 'Cooking', 'Mehendi', 'Packing', 'Photos', 'Cleaning',
  'Tutoring', 'Gardening', 'DJ', 'Data entry', 'Pet care', 'Plumbing', 'Haircuts', 'Baking', 'Delivery',
  'Event setup', 'Billing', 'Moving', 'Video editing',
];

export const WORKER_SKILLS = ['Packing', 'Haircuts', 'Painting', 'Photos', 'Mehendi', 'Gardening', 'Tutoring', 'Pet care', 'Cooking', 'DJ'];

const tone = {
  brown: { skin: '#a8663c', skin2: '#8a4f2c' },
  warm: { skin: '#b87446', skin2: '#965a33' },
  tan: { skin: '#c98d5e', skin2: '#a87045' },
  light: { skin: '#dba678', skin2: '#bd8659' },
  deep: { skin: '#7d4a2b', skin2: '#63381f' },
};
const yellow = { bg: '#ffd02b', halo: '#ffdf6b' };
const orange = { bg: '#ff8a3d', halo: '#ffa65c' };
const blue = { bg: '#6f8bff', halo: '#8fa5ff' };
const pink = { bg: '#ff9cc4', halo: '#ffb8d5' };

// "reply" decides how each pretend worker answers, so every situation can be tried:
// yes = accepts, no = declines, silent = lets the 30 seconds run out.
export const PEOPLE: Person[] = [
  { id: 1, name: 'Ravi', age: 24, gender: 'Man', km: 0.4, skills: ['Wiring', 'Plumbing', 'Event setup'], shifts: 31, line: 'Fans, switches, lights. I bring my own tools.', tags: ['Wiring', 'Fan repair', 'Drilling'], trade: 'wiring and repairs', reply: 'yes', look: { ...yellow, ...tone.brown, hair: '#1c0f14', shirt: '#ffffff', shade: '#dfe4f7', apron: '#2447d8', pocket: '#1a34a8', style: 'short', hat: 'cap', hatColor: '#2447d8', hatColor2: '#1a34a8' } },
  { id: 6, name: 'Asha', age: 27, gender: 'Woman', km: 0.6, skills: ['Mehendi', 'Packing', 'Event setup'], shifts: 19, line: 'Bridal and quick party designs.', tags: ['Mehendi', 'Rangoli', 'Gift wrap'], trade: 'mehendi and gift wrap', reply: 'yes', look: { ...blue, ...tone.warm, hair: '#1c0f14', shirt: '#ffffff', shade: '#dfe4f7', apron: '#21061a', pocket: '#4b2540', style: 'longBack' } },
  { id: 2, name: 'Meena', age: 38, gender: 'Woman', km: 0.7, skills: ['Tailoring', 'Cleaning'], shifts: 58, line: 'Blouses, hems and urgent alterations.', tags: ['Tailoring', 'Alterations', 'Fall and pico'], trade: 'tailoring', reply: 'yes', look: { ...orange, ...tone.warm, hair: '#26121b', shirt: '#7a0b41', shade: '#5f0631', apron: '#ffd02b', pocket: '#f2b20c', style: 'longBack' } },
  { id: 7, name: 'Farhan', age: 20, gender: 'Man', km: 0.9, skills: ['Shop helper', 'Delivery', 'Packing', 'Moving'], shifts: 7, line: 'Quick on my feet and good with customers.', tags: ['Counter', 'Delivery', 'Packing'], trade: 'shop help and delivery', reply: 'no', look: { ...pink, ...tone.tan, hair: '#1c0f14', shirt: '#2447d8', shade: '#1a34a8', apron: '#ffd02b', pocket: '#f2b20c', style: 'short' } },
  { id: 8, name: 'Nisha', age: 23, gender: 'Woman', km: 1.0, skills: ['Photos', 'Video editing', 'Tutoring', 'Data entry'], shifts: 14, line: 'Product photos, reels and maths tuition.', tags: ['Photos', 'Reels', 'Maths'], trade: 'photos and tuition', reply: 'yes', look: { ...yellow, ...tone.light, hair: '#3a0a2c', shirt: '#d40f66', shade: '#a5084d', apron: '#21061a', pocket: '#4b2540', style: 'long' } },
  { id: 3, name: 'Imran', age: 29, gender: 'Man', km: 1.2, skills: ['Painting', 'Cleaning', 'Moving'], shifts: 12, line: 'Walls, shutters and hand-painted signs.', tags: ['Wall paint', 'Sign boards', 'Putty'], trade: 'painting', reply: 'yes', look: { ...blue, ...tone.tan, hair: '#1c0f14', shirt: '#21061a', shade: '#12030e', apron: '#ffffff', pocket: '#dfe4f7', style: 'short', hat: 'cap', hatColor: '#d40f66', hatColor2: '#a5084d', beard: true } },
  { id: 9, name: 'Dev', age: 26, gender: 'Man', km: 1.4, skills: ['DJ', 'Haircuts', 'Event setup'], shifts: 22, line: 'Parties, small weddings, my own speakers.', tags: ['DJ', 'Sound', 'Haircuts'], trade: 'DJ and sound', reply: 'yes', look: { ...orange, ...tone.brown, hair: '#1c0f14', shirt: '#ffd02b', shade: '#f2b20c', apron: '#21061a', pocket: '#4b2540', style: 'short', beard: true } },
  { id: 10, name: 'Lata', age: 42, gender: 'Woman', km: 1.6, skills: ['Cooking', 'Baking', 'Cleaning'], shifts: 76, line: 'Home food for ten or a hundred.', tags: ['Thali', 'Dosa', 'Prep'], trade: 'cooking', reply: 'silent', look: { ...yellow, ...tone.deep, hair: '#26121b', shirt: '#ffffff', shade: '#dfe4f7', apron: '#d40f66', pocket: '#a5084d', style: 'long', hat: 'chef', hatColor: '#ffffff', hatColor2: '#ffd9e8' } },
  { id: 4, name: 'Tara', age: 21, gender: 'Woman', km: 1.8, skills: ['Cooking', 'Shop helper'], shifts: 0, line: 'I make great momos. Give me one try.', tags: ['Momos', 'Noodles', 'Prep'], trade: 'cooking', reply: 'yes', look: { ...pink, ...tone.light, hair: '#3a0a2c', shirt: '#2447d8', shade: '#1a34a8', apron: '#ffffff', pocket: '#ffd9e8', style: 'long', hat: 'chef', hatColor: '#ffffff', hatColor2: '#ffd9e8' } },
  { id: 11, name: 'Mohan', age: 51, gender: 'Man', km: 2.2, skills: ['Gardening', 'Pet care'], shifts: 40, line: 'Balcony plants, lawns and friendly dogs.', tags: ['Plants', 'Lawn', 'Dog walks'], trade: 'gardening', reply: 'yes', look: { ...blue, ...tone.deep, hair: '#4a4148', shirt: '#ffffff', shade: '#dfe4f7', apron: '#2447d8', pocket: '#1a34a8', style: 'short', hat: 'cap', hatColor: '#ffd02b', hatColor2: '#f2b20c' } },
  { id: 5, name: 'Joseph', age: 45, gender: 'Man', km: 2.6, skills: ['Shop helper', 'Billing', 'Packing', 'Data entry'], shifts: 94, line: 'Stock, billing and a queue out the door.', tags: ['Billing', 'Stocking', 'Packing'], trade: 'shop help and billing', reply: 'yes', look: { ...yellow, ...tone.deep, hair: '#4a4148', shirt: '#d40f66', shade: '#a5084d', apron: '#ffffff', pocket: '#f4e6ee', style: 'short' } },
];

export const GIGS: Gig[] = [
  { id: 'photos', tag: 'Photos', skill: 'Photos', job: 'Birthday photos', shop: 'Sunrise Hall', address: '3, Lake View Road', pay: 1200, hours: 4, walk: 9, km: 0.7, start: 'At 6 pm', x: 282, y: 160, bg: '#ffd02b', fg: '#21061a' },
  { id: 'packing', tag: 'Packing', skill: 'Packing', job: 'Pack festival orders', shop: 'Lakshmi Stores', address: '12, 5th Main Road', pay: 900, hours: 6, walk: 5, km: 0.4, start: 'Right now', x: 96, y: 292, bg: '#d40f66', fg: '#ffffff' },
  { id: 'mehendi', tag: 'Mehendi', skill: 'Mehendi', job: 'Mehendi for ten', shop: 'Family function', address: '8, Temple Street', pay: 800, hours: 3, walk: 14, km: 1.2, start: 'At 4 pm', x: 315, y: 305, bg: '#ff9cc4', fg: '#21061a' },
  { id: 'dogs', tag: 'Dog walk', skill: 'Pet care', job: 'Walk two dogs', shop: 'Green Park flats', address: 'Block C, Green Park', pay: 250, hours: 1, walk: 7, km: 0.6, start: 'At 5 pm', x: 117, y: 165, bg: '#ffffff', fg: '#21061a' },
  { id: 'painting', tag: 'Painting', skill: 'Painting', job: 'Paint a shop shutter', shop: 'City Cycles', address: '41, Station Road', pay: 700, hours: 5, walk: 11, km: 0.9, start: 'Right now', x: 179, y: 461, bg: '#6f8bff', fg: '#21061a' },
  { id: 'tutor', tag: 'Tutor', skill: 'Tutoring', job: 'Maths help, class 6', shop: 'Home visit', address: '27, 2nd Cross', pay: 300, hours: 1, walk: 12, km: 1.0, start: 'At 7 pm', x: 318, y: 454, bg: '#ffffff', fg: '#21061a' },
];

export const SAMPLE_CODE = '4172'; // start code
export const SAMPLE_OTP = '123456'; // login code
export const SAMPLE_PHONE = '+91 90000 00000';
