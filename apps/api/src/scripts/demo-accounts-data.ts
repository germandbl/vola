import {
  DeliveryFeeBasis,
  OrganizationType,
  Permission,
  RoleName,
} from '@vola/shared';
import {
  createOpeningHours,
  type SeedOrganization,
  type SeedUser,
} from './seed-data.js';

// Personas y comercio inventados. El dominio .test está reservado: ningún correo llega a una persona real.
export const DEMO_PLATFORM_USERS: SeedUser[] = [
  {
    name: 'Sofía Demo Mejía',
    email: 'superadmin@vola-demo.test',
    phoneNumber: '+50430000001',
    role: RoleName.Superadmin,
  },
  {
    name: 'Carlos Demo Núñez',
    email: 'admin.vola@vola-demo.test',
    phoneNumber: '+50430000002',
    role: RoleName.Administrator,
  },
  {
    name: 'Lucía Demo Ponce',
    email: 'agente.vola@vola-demo.test',
    phoneNumber: '+50430000003',
    role: RoleName.Agent,
    permissions: [
      Permission.ViewOrganizations,
      Permission.CreateOrders,
      Permission.AssignOrders,
      Permission.ManageOrders,
    ],
  },
  {
    name: 'Mario Demo Reyes',
    email: 'motorista@vola-demo.test',
    phoneNumber: '+50430000004',
    role: RoleName.Driver,
    countryCode: 'HN',
  },
];

export const DEMO_MERCHANT_ORGANIZATION: SeedOrganization = {
  name: 'Pupusería La Demo',
  type: OrganizationType.Merchant,
  countryCode: 'HN',
  teamNames: ['Despacho'],
  merchants: [
    {
      name: 'Pupusería La Demo',
      contactName: 'Rosa Demo Andino',
      contactEmail: 'admin.comercio@vola-demo.test',
      contactPhone: '+50430000005',
      branches: [
        {
          name: 'Col. Palmira',
          address: 'Col. Palmira, avenida República de Chile, Tegucigalpa',
          latitude: 14.098915,
          longitude: -87.190721,
          openingHours: createOpeningHours('07:00', '21:00'),
        },
      ],
      deliveryFeeBasis: DeliveryFeeBasis.Distance,
      deliveryFeeRate: {
        ranges: [
          { upToKm: 3, fee: 30 },
          { upToKm: 6, fee: 45 },
          { upToKm: null, fee: 60 },
        ],
        extraFeePerKm: null,
      },
    },
  ],
  users: [
    {
      name: 'Rosa Demo Andino',
      email: 'admin.comercio@vola-demo.test',
      phoneNumber: '+50430000005',
      role: RoleName.Administrator,
    },
    {
      name: 'Diego Demo Lagos',
      email: 'agente.comercio@vola-demo.test',
      phoneNumber: '+50430000006',
      role: RoleName.Agent,
      teamName: 'Despacho',
      permissions: [
        Permission.CreateOrders,
        Permission.AssignOrders,
        Permission.ManageOrders,
      ],
    },
  ],
};
