import { ApartmentStatus } from '@prisma/client';

export interface SeedApartment {
  unitName: string;
  unitNumber: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  floor?: number;
  amenities: string[];
  description: string;
  status?: ApartmentStatus;
  /** picsum.photos image ids downloaded into object storage at seed time. */
  samplePhotoIds: number[];
}

export interface SeedProject {
  name: string;
  city: string;
  description: string;
  apartments: SeedApartment[];
}

export const SEED_PROJECTS: SeedProject[] = [
  {
    name: 'Palm Hills October',
    city: '6th of October City',
    description:
      'Established West Cairo compound with mature landscaping, clubhouses, and quick access to the 26th of July corridor.',
    apartments: [
      {
        unitName: 'Garden-View Two-Bedroom',
        unitNumber: 'PH-A2-04',
        price: 4_850_000,
        bedrooms: 2,
        bathrooms: 2,
        areaSqm: 128,
        floor: 2,
        amenities: ['Balcony', 'Underground parking', 'Clubhouse access'],
        description:
          'Bright two-bedroom apartment overlooking the central gardens, with a fitted kitchen, built-in wardrobes, and a shaded south-facing balcony.',
        samplePhotoIds: [1029, 1040],
      },
      {
        unitName: 'Sunset Terrace Duplex',
        unitNumber: 'PH-D1-12',
        price: 9_200_000,
        bedrooms: 4,
        bathrooms: 3,
        areaSqm: 240,
        floor: 4,
        amenities: [
          'Private roof terrace',
          'Maid’s room',
          'Two parking slots',
          'Storage room',
        ],
        description:
          'Upper duplex with a west-facing roof terrace, double-height reception, and separate family living area on the top floor.',
        samplePhotoIds: [1031, 1043, 164],
      },
      {
        unitName: 'Cozy Studio by the Club',
        unitNumber: 'PH-S3-07',
        price: 2_150_000,
        bedrooms: 0,
        bathrooms: 1,
        areaSqm: 58,
        floor: 1,
        amenities: ['Furnished kitchenette', 'Club membership'],
        description:
          'Efficient studio a two-minute walk from the clubhouse — ideal as a first home or a rental unit.',
        status: ApartmentStatus.RESERVED,
        samplePhotoIds: [1047],
      },
    ],
  },
  {
    name: 'Madinaty',
    city: 'New Cairo',
    description:
      'A fully integrated city on the eastern edge of Cairo with schools, medical centres, malls, and long green corridors.',
    apartments: [
      {
        unitName: 'Central Park One-Bedroom',
        unitNumber: 'MD-B7-21',
        price: 2_900_000,
        bedrooms: 1,
        bathrooms: 1,
        areaSqm: 82,
        floor: 6,
        amenities: ['Park view', 'Elevator', '24/7 security'],
        description:
          'One-bedroom apartment directly overlooking the central park strip, finished to a high standard and ready to move in.',
        samplePhotoIds: [1054, 1057],
      },
      {
        unitName: 'Family Corner Three-Bedroom',
        unitNumber: 'MD-C2-08',
        price: 6_400_000,
        bedrooms: 3,
        bathrooms: 2,
        areaSqm: 165,
        floor: 3,
        amenities: ['Corner unit', 'Two balconies', 'Underground parking'],
        description:
          'Corner three-bedroom with cross ventilation, two balconies, and an open-plan kitchen — a five-minute walk from the international schools cluster.',
        samplePhotoIds: [1060, 1067, 188],
      },
      {
        unitName: 'Golf-Edge Two-Bedroom',
        unitNumber: 'MD-G5-15',
        price: 5_100_000,
        bedrooms: 2,
        bathrooms: 2,
        areaSqm: 140,
        floor: 5,
        amenities: ['Golf view', 'Smart home wiring'],
        description:
          'Two-bedroom unit on the golf edge with uninterrupted fairway views from the reception and master bedroom.',
        status: ApartmentStatus.SOLD,
        samplePhotoIds: [1076],
      },
    ],
  },
  {
    name: 'Zed East',
    city: 'New Cairo',
    description:
      'Contemporary towers and low-rise clusters arranged around a large central park, developed by Ora.',
    apartments: [
      {
        unitName: 'Skyline Loft',
        unitNumber: 'ZE-T1-1802',
        price: 7_800_000,
        bedrooms: 2,
        bathrooms: 2,
        areaSqm: 130,
        floor: 18,
        amenities: ['Floor-to-ceiling glazing', 'Concierge', 'Gym access'],
        description:
          'High-floor loft-style two-bedroom with floor-to-ceiling glazing and open views over the central park towards the skyline.',
        samplePhotoIds: [1080, 429],
      },
      {
        unitName: 'Park-Front Three-Bedroom',
        unitNumber: 'ZE-L4-03',
        price: 8_900_000,
        bedrooms: 3,
        bathrooms: 3,
        areaSqm: 185,
        floor: 2,
        amenities: ['Direct park access', 'Double parking', 'Storage room'],
        description:
          'Low-rise three-bedroom opening directly onto the park lawn, with an extra-deep terrace for outdoor dining.',
        samplePhotoIds: [1084, 260],
      },
      {
        unitName: 'Executive One-Bedroom',
        unitNumber: 'ZE-T2-0904',
        price: 3_750_000,
        bedrooms: 1,
        bathrooms: 1,
        areaSqm: 74,
        floor: 9,
        amenities: ['Co-working lounge', 'Gym access'],
        description:
          'Compact one-bedroom designed for professionals — a short elevator ride from the tower co-working lounge and gym.',
        samplePhotoIds: [447],
      },
      {
        unitName: 'Penthouse North',
        unitNumber: 'ZE-T1-2501',
        price: 15_500_000,
        bedrooms: 4,
        bathrooms: 4,
        areaSqm: 320,
        floor: 25,
        amenities: [
          'Wraparound terrace',
          'Private elevator lobby',
          'Panoramic views',
        ],
        description:
          'Full-floor penthouse with a wraparound terrace, private elevator lobby, and panoramic views across New Cairo.',
        samplePhotoIds: [402, 305, 350],
      },
    ],
  },
  {
    name: 'Mountain View iCity',
    city: 'New Cairo',
    description:
      'A smart-city compound built around the central lagoon and connected parks, with pedestrian-first streets.',
    apartments: [
      {
        unitName: 'Lagoon-View Two-Bedroom',
        unitNumber: 'MV-P2-11',
        price: 5_600_000,
        bedrooms: 2,
        bathrooms: 2,
        areaSqm: 135,
        floor: 3,
        amenities: ['Lagoon view', 'Balcony', 'Clubhouse access'],
        description:
          'Two-bedroom apartment overlooking the lagoon promenade, with an east-facing balcony that catches the morning light.',
        samplePhotoIds: [280, 1029],
      },
      {
        unitName: 'iVilla Garden Three-Bedroom',
        unitNumber: 'MV-IV-22',
        price: 10_400_000,
        bedrooms: 3,
        bathrooms: 3,
        areaSqm: 210,
        floor: 0,
        amenities: [
          'Private garden',
          'Outdoor kitchen hookup',
          'Two parking slots',
        ],
        description:
          'Ground iVilla with a 90 m² private garden and direct access to the connected-parks spine of the compound.',
        samplePhotoIds: [1043, 1054],
      },
      {
        unitName: 'Club Park Studio',
        unitNumber: 'MV-S1-05',
        price: 2_400_000,
        bedrooms: 0,
        bathrooms: 1,
        areaSqm: 62,
        floor: 1,
        amenities: ['Park view', 'Furnished kitchenette'],
        description:
          'Studio overlooking Club Park with a smart layout that fits a full living area, sleeping nook, and work corner.',
        samplePhotoIds: [188],
      },
      {
        unitName: 'Mountain Breeze Two-Bedroom',
        unitNumber: 'MV-P4-09',
        price: 5_950_000,
        bedrooms: 2,
        bathrooms: 2,
        areaSqm: 142,
        floor: 7,
        amenities: ['High floor', 'Balcony', 'Smart home wiring'],
        description:
          'High-floor two-bedroom with open views, prewired smart-home controls, and a generous master suite.',
        samplePhotoIds: [1067, 1080],
      },
    ],
  },
];
