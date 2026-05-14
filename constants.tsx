
import { Room, RoomStatus, Guest, Booking, RoomCategory, Task, TaskStatus, TaskPriority, TaskType, Feedback, StaffMember, StaffStatus, TaskTemplate, UserRole, MenuItem, Conversation, StaffConversation, Language, Company, ConsentRecord, PrivacyRequest, DataRetentionPolicy } from './types';

export const INITIAL_COMPANIES: Company[] = [
  {
    id: 'stayos',
    name: 'StayOS Hotels & Resorts',
    subdomain: 'stayos',
    primaryColor: '#4f46e5',
    secondaryColor: '#10b981',
    address: '123 Luxury Ave, Beverly Hills, CA 90210',
    phone: '+1 (555) 123-4567',
    email: 'contact@stayos.com',
    website: 'https://stayos.com',
    timezone: 'America/Los_Angeles',
    currency: 'USD',
    createdAt: '2026-01-01T00:00:00Z',
    status: 'active'
  }
];

export const TRANSLATIONS: Record<Language, any> = {
  en: {
    dashboard: 'Dashboard',
    rooms: 'Rooms',
    bookings: 'Bookings',
    guests: 'Guests',
    messages: 'Messaging',
    staff: 'Staff Directory',
    tasks: 'Tasks',
    inbox: 'Staff Inbox',
    staffChat: 'Staff Chat',
    feedback: 'Feedback',
    revenue: 'Revenue',
    analytics: 'Analytics',
    settings: 'Settings',
    signOut: 'Sign Out',
    totalRevenue: 'Total Revenue',
    occupancyRate: 'Occupancy Rate',
    guestRating: 'Guest Rating',
    operationTasks: 'Operation Tasks',
    directBookingsBanner: 'Direct Bookings Advantage',
    previewPortal: 'Preview Guest Portal',
    vsLastMonth: 'vs last month',
    unfinishedTasks: 'Unfinished tasks',
    internalReviews: 'internal reviews',
    occupied: 'Occupied',
    privacy: 'Data Protection',
    security: 'Security',
    securityOverview: 'Security Overview',
    privacyOverview: 'Privacy Overview',
    guestPrivacy: 'Guest Privacy',
    consentManagement: 'Consent Management',
    auditLog: 'Audit Log',
    dataRetention: 'Data Retention',
    totalGuests: 'Total Guests',
    consentRate: 'Consent Rate',
    openRequests: 'Open Requests',
    expiringRecords: 'Expiring Records',
    pastRetention: 'Past Retention',
    dataExport: 'Export Data',
    rightToErasure: 'Right to Erasure',
    anonymizeGuest: 'Anonymize Guest',
    confirmAnonymize: 'This will permanently anonymize all personal data for this guest. This action cannot be undone.',
    dataAccess: 'Data Access Request',
    noAuditLogs: 'No audit logs recorded yet',
    retentionPolicy: 'Retention Policy',
    autoPurge: 'Auto Purge',
    retentionDays: 'Retention Days',
    recordsCount: 'Records',
  },
  fr: {
    dashboard: 'Tableau de bord',
    rooms: 'Chambres',
    bookings: 'Réservations',
    guests: 'Clients',
    messages: 'Messagerie',
    staff: 'Annuaire du personnel',
    tasks: 'Tâches',
    inbox: 'Boîte de réception',
    staffChat: 'Discussion personnel',
    feedback: 'Commentaires',
    revenue: 'Revenus',
    analytics: 'Analyses',
    settings: 'Paramètres',
    signOut: 'Déconnexion',
    totalRevenue: 'Revenu Total',
    occupancyRate: 'Taux d\'occupation',
    guestRating: 'Note des clients',
    operationTasks: 'Tâches opérationnelles',
    directBookingsBanner: 'Avantage des réservations directes',
    previewPortal: 'Aperçu du portail client',
    vsLastMonth: 'par rapport au mois dernier',
    unfinishedTasks: 'Tâches inachevées',
    internalReviews: 'avis internes',
    occupied: 'Occupé',
    privacy: 'Protection des données',
    security: 'Sécurité',
    securityOverview: 'Aperçu de la sécurité',
    privacyOverview: 'Aperçu de la confidentialité',
    guestPrivacy: 'Confidentialité des clients',
    consentManagement: 'Gestion des consentements',
    auditLog: 'Journal d\'audit',
    dataRetention: 'Conservation des données',
    totalGuests: 'Nombre total de clients',
    consentRate: 'Taux de consentement',
    openRequests: 'Demandes ouvertes',
    expiringRecords: 'Enregistrements expirant',
    pastRetention: 'Au-delà de la rétention',
    dataExport: 'Exporter les données',
    rightToErasure: 'Droit à l\'effacement',
    anonymizeGuest: 'Anonymiser le client',
    confirmAnonymize: 'Cela anonymisera définitivement toutes les données personnelles de ce client. Cette action est irréversible.',
    dataAccess: 'Demande d\'accès aux données',
    noAuditLogs: 'Aucun journal d\'audit enregistré',
    retentionPolicy: 'Politique de conservation',
    autoPurge: 'Purge automatique',
    retentionDays: 'Jours de conservation',
    recordsCount: 'Enregistrements',
  }
};

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'c1',
    guestId: 'g1',
    guestName: 'John Doe',
    roomNumber: '101',
    lastMessage: 'Can I get extra towels please?',
    lastTimestamp: new Date().toISOString(),
    unreadCount: 1,
    messages: [
      { id: 'm1', sender: 'guest', text: 'Hello, our room is great!', timestamp: '2024-05-20T10:00:00Z' },
      { id: 'm2', sender: 'staff', text: 'Glad you like it! Let us know if you need anything.', timestamp: '2024-05-20T10:05:00Z' },
      { id: 'm3', sender: 'guest', text: 'Can I get extra towels please?', timestamp: new Date().toISOString() },
    ]
  },
  {
    id: 'c2',
    guestId: 'g2',
    guestName: 'Jane Smith',
    roomNumber: '301',
    lastMessage: 'Thank you for the wine!',
    lastTimestamp: '2024-05-21T14:30:00Z',
    unreadCount: 0,
    messages: [
      { id: 'm4', sender: 'staff', text: 'Welcome to StayOS, Jane!', timestamp: '2024-05-21T14:00:00Z' },
      { id: 'm5', sender: 'guest', text: 'Thank you for the wine!', timestamp: '2024-05-21T14:30:00Z' },
    ]
  }
];

export const INITIAL_STAFF_CONVERSATIONS: StaffConversation[] = [
  {
    id: 'sc1',
    participants: ['s1', 's3'],
    participantNames: ['Maria Garcia', 'Sarah Chen'],
    participantAvatars: ['https://picsum.photos/seed/s1/100', 'https://picsum.photos/seed/s3/100'],
    lastMessage: 'Room 103 deep clean is done, ready for inspection.',
    lastTimestamp: new Date().toISOString(),
    unreadCount: 0,
    messages: [
      { id: 'sm1', senderId: 's3', senderName: 'Sarah Chen', text: 'Maria, is room 103 ready for check-in?', timestamp: '2026-05-14T09:00:00Z', read: true },
      { id: 'sm2', senderId: 's1', senderName: 'Maria Garcia', text: 'Almost done, just finishing the bathroom sanitization.', timestamp: '2026-05-14T09:15:00Z', read: true },
      { id: 'sm3', senderId: 's1', senderName: 'Maria Garcia', text: 'Room 103 deep clean is done, ready for inspection.', timestamp: new Date().toISOString(), read: true },
    ]
  },
  {
    id: 'sc2',
    participants: ['s2', 's5'],
    participantNames: ['Dave Miller', 'Agyiri Sakyi'],
    participantAvatars: ['https://picsum.photos/seed/s2/100', 'https://picsum.photos/seed/s5/100'],
    lastMessage: 'AC unit needs a replacement part, ordering now.',
    lastTimestamp: new Date().toISOString(),
    unreadCount: 1,
    messages: [
      { id: 'sm4', senderId: 's5', senderName: 'Agyiri Sakyi', text: 'Dave, what\'s the status on the AC in room 202?', timestamp: '2026-05-14T10:00:00Z', read: true },
      { id: 'sm5', senderId: 's2', senderName: 'Dave Miller', text: 'AC unit needs a replacement part, ordering now.', timestamp: new Date().toISOString(), read: false },
    ]
  },
  {
    id: 'sc3',
    participants: ['s3', 's4', 's5'],
    participantNames: ['Sarah Chen', 'James Wilson', 'Agyiri Sakyi'],
    participantAvatars: ['https://picsum.photos/seed/s3/100', 'https://picsum.photos/seed/s4/100', 'https://picsum.photos/seed/s5/100'],
    lastMessage: 'VIP guest for suite 301 arriving at 3pm, prepare welcome kit.',
    lastTimestamp: '2026-05-14T08:30:00Z',
    unreadCount: 0,
    messages: [
      { id: 'sm6', senderId: 's5', senderName: 'Agyiri Sakyi', text: 'Team, VIP guest for suite 301 arriving at 3pm, prepare welcome kit.', timestamp: '2026-05-14T08:30:00Z', read: true },
      { id: 'sm7', senderId: 's4', senderName: 'James Wilson', text: 'I\'ll arrange the champagne and fruit basket.', timestamp: '2026-05-14T08:35:00Z', read: true },
      { id: 'sm8', senderId: 's3', senderName: 'Sarah Chen', text: 'Front desk will have keys ready and do a express check-in.', timestamp: '2026-05-14T08:40:00Z', read: true },
    ]
  }
];

export const INITIAL_MENU: MenuItem[] = [
  { id: 'm1', companyId: 'stayos', name: 'Classic Eggs Benedict', description: 'Two poached eggs, Canadian bacon, hollandaise sauce on toasted English muffins.', price: 18, category: 'Breakfast', image: 'https://images.unsplash.com/photo-1608039829572-78524f79c4c7?auto=format&fit=crop&q=80&w=400', available: true },
  { id: 'm2', companyId: 'stayos', name: 'Wagyu Beef Burger', description: '8oz Wagyu patty, aged cheddar, caramelized onions, truffle aioli on brioche.', price: 28, category: 'Main Course', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400', available: true },
  { id: 'm3', companyId: 'stayos', name: 'Wild Mushroom Risotto', description: 'Arborio rice, seasonal forest mushrooms, parmesan reggiano, truffle oil.', price: 24, category: 'Main Course', image: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&q=80&w=400', available: true },
  { id: 'm4', companyId: 'stayos', name: 'Dark Chocolate Lava Cake', description: 'Warm center, vanilla bean gelato, raspberry coulis.', price: 14, category: 'Desserts', image: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&q=80&w=400', available: true },
  { id: 'm5', companyId: 'stayos', name: 'Signature Old Fashioned', description: 'Premium bourbon, bitters, orange zest, hand-cut ice.', price: 16, category: 'Drinks', image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&q=80&w=400', available: true },
  { id: 'm6', companyId: 'stayos', name: 'Fresh Seasonal Fruit Platter', description: 'Slices of melon, berries, grapes, and exotic tropical fruits.', price: 15, category: 'Breakfast', image: 'https://images.unsplash.com/photo-1490818387583-1baba5e638af?auto=format&fit=crop&q=80&w=400', available: true },
  { id: 'm7', companyId: 'stayos', name: 'Artisanal Cheese Board', description: 'Selection of 3 local cheeses, honey, nuts, and crackers.', price: 22, category: 'Snacks', image: 'https://images.unsplash.com/photo-1631451095765-2c91616fc9e6?auto=format&fit=crop&q=80&w=400', available: true },
];

// Hashed passwords for demo accounts (password: "SecurePass123!")
const DEMO_PASSWORD_HASH = 'efe5e46562838eb6afd1cb753f27a7616bf474188899dc69e0e733aa4c3d3de0'; // SHA-256 hash with salt

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 's1',
    companyId: 'stayos',
    name: 'Maria Garcia',
    email: 'maria@stayos.com',
    password: DEMO_PASSWORD_HASH,
    role: 'Head Housekeeper',
    department: 'Housekeeping',
    permissionRole: UserRole.HOUSEKEEPING,
    status: StaffStatus.AVAILABLE,
    avatar: 'https://picsum.photos/seed/s1/100',
    phone: '555-0101',
    accessKeys: [
      { id: 'ak1', key: 'hk_abc123def456', createdAt: '2024-01-15T10:00:00Z', lastUsed: '2024-05-20T14:30:00Z', description: 'Housekeeping API Access', active: true },
      { id: 'ak2', key: 'hk_xyz789ghi012', createdAt: '2024-03-01T09:00:00Z', description: 'Backup Access Key', active: false }
    ]
  },
  {
    id: 's2',
    companyId: 'stayos',
    name: 'Dave Miller',
    email: 'dave@stayos.com',
    password: DEMO_PASSWORD_HASH,
    role: 'Senior Technician',
    department: 'Maintenance',
    permissionRole: UserRole.MAINTENANCE,
    status: StaffStatus.BUSY,
    avatar: 'https://picsum.photos/seed/s2/100',
    phone: '555-0102',
    accessKeys: [
      { id: 'ak3', key: 'mt_jkl345mno678', createdAt: '2024-02-10T11:00:00Z', lastUsed: '2024-05-19T16:45:00Z', description: 'Maintenance System Access', active: true }
    ]
  },
  {
    id: 's3',
    companyId: 'stayos',
    name: 'Sarah Chen',
    email: 'sarah@stayos.com',
    password: DEMO_PASSWORD_HASH,
    role: 'Receptionist',
    department: 'Front Desk',
    permissionRole: UserRole.FRONT_DESK,
    status: StaffStatus.AVAILABLE,
    avatar: 'https://picsum.photos/seed/s3/100',
    phone: '555-0103',
    accessKeys: [
      { id: 'ak4', key: 'fd_pqr901stu234', createdAt: '2024-01-20T08:30:00Z', lastUsed: '2024-05-21T12:15:00Z', description: 'Front Desk Terminal', active: true },
      { id: 'ak5', key: 'fd_vwx567yza890', createdAt: '2024-04-05T14:20:00Z', description: 'Mobile App Access', active: true }
    ]
  },
  {
    id: 's4',
    companyId: 'stayos',
    name: 'James Wilson',
    email: 'james@stayos.com',
    password: DEMO_PASSWORD_HASH,
    role: 'Concierge',
    department: 'Concierge',
    permissionRole: UserRole.FRONT_DESK,
    status: StaffStatus.OFFLINE,
    avatar: 'https://picsum.photos/seed/s4/100',
    phone: '555-0104',
    accessKeys: [
      { id: 'ak6', key: 'cg_bcd123efg456', createdAt: '2024-02-15T13:00:00Z', description: 'Concierge Portal', active: true }
    ]
  },
  {
    id: 's5',
    companyId: 'stayos',
    name: 'Agyiri Sakyi',
    email: 'agyirisakyi@stayos.com',
    password: DEMO_PASSWORD_HASH,
    role: 'General Manager',
    department: 'Management',
    permissionRole: UserRole.ADMIN,
    status: StaffStatus.AVAILABLE,
    avatar: 'https://picsum.photos/seed/s5/100',
    phone: '0208211356',
    accessKeys: [
      { id: 'ak7', key: 'admin_ghi789jkl012', createdAt: '2024-01-01T00:00:00Z', lastUsed: '2024-05-21T09:30:00Z', description: 'Full Admin Access', active: true },
      { id: 'ak8', key: 'admin_mno345pqr678', createdAt: '2024-03-15T10:00:00Z', description: 'Emergency Access', active: true },
      { id: 'ak9', key: 'admin_stu901vwx234', createdAt: '2024-02-28T15:45:00Z', description: 'Revoked Key', active: false }
    ],
    restCredentials: [
      {
        id: 'rc1',
        service: 'firebase' as any,
        apiKey: 'AIzaSyC_dX5748d3xPWb-eRVJxmllcGrechODPM',
        createdAt: '2026-01-01T00:00:00Z',
        description: 'Firebase Production API Key',
        active: true,
        encrypted: false
      },
      {
        id: 'rc2',
        service: 'gemini' as any,
        apiKey: 'demo_gemini_api_key_12345',
        createdAt: '2024-02-15T10:00:00Z',
        description: 'Google Gemini AI Service',
        active: true,
        encrypted: false
      }
    ]
  },
];

export const INITIAL_CATEGORIES: RoomCategory[] = [
  { id: 'cat1', companyId: 'stayos', name: 'Standard Room', basePrice: 100, capacity: 2, amenities: ['Free Wi-Fi', 'TV', 'Work Desk', 'Mini Fridge', 'Air Conditioning'] },
  { id: 'cat2', companyId: 'stayos', name: 'Superior Room', basePrice: 150, capacity: 2, amenities: ['Free Wi-Fi', 'Mini Bar', 'Smart TV', 'Balcony', 'Room Service', 'Air Conditioning'] },
  { id: 'cat3', companyId: 'stayos', name: 'Deluxe Room', basePrice: 200, capacity: 2, amenities: ['Free Wi-Fi', 'Mini Bar', 'Ocean View', 'Smart TV', 'Balcony', 'Nespresso Machine', 'Bath Tub', 'Room Service'] },
];

export const INITIAL_ROOMS: Room[] = [
  { id: '1', companyId: 'stayos', number: '101', categoryId: 'cat1', status: RoomStatus.AVAILABLE, floor: 1, maintenanceHistory: [] },
  { id: '2', companyId: 'stayos', number: '102', categoryId: 'cat1', status: RoomStatus.OCCUPIED, floor: 1, maintenanceHistory: [] },
  { id: '3', companyId: 'stayos', number: '103', categoryId: 'cat2', status: RoomStatus.CLEANING, floor: 1, maintenanceHistory: [] },
  { id: '4', companyId: 'stayos', number: '201', categoryId: 'cat3', status: RoomStatus.AVAILABLE, floor: 2, maintenanceHistory: [] },
  { id: '5', companyId: 'stayos', number: '202', categoryId: 'cat3', status: RoomStatus.MAINTENANCE, floor: 2, maintenanceHistory: [] },
  { id: '6', companyId: 'stayos', number: '301', categoryId: 'cat3', status: RoomStatus.OCCUPIED, floor: 3, maintenanceHistory: [] },
  { id: '7', companyId: 'stayos', number: '104', categoryId: 'cat2', status: RoomStatus.AVAILABLE, floor: 1, maintenanceHistory: [] },
  { id: '8', companyId: 'stayos', number: '203', categoryId: 'cat3', status: RoomStatus.AVAILABLE, floor: 2, maintenanceHistory: [] },
  { id: '9', companyId: 'stayos', number: '204', categoryId: 'cat2', status: RoomStatus.AVAILABLE, floor: 2, maintenanceHistory: [] },
  { id: '10', companyId: 'stayos', number: '302', categoryId: 'cat3', status: RoomStatus.AVAILABLE, floor: 3, maintenanceHistory: [] },
];

export const INITIAL_GUESTS: Guest[] = [
  { id: 'g1', companyId: 'stayos', name: 'John Doe', email: 'john@example.com', phone: '+123456789', location: 'New York, USA', documentId: 'PASS123', nationality: 'USA', ageGroup: '36-50' },
  { id: 'g2', companyId: 'stayos', name: 'Jane Smith', email: 'jane@example.com', phone: '+987654321', location: 'London, UK', documentId: 'ID987', nationality: 'UK', ageGroup: '26-35' },
  { id: 'g3', companyId: 'stayos', name: 'Hans Mueller', email: 'hans@example.com', phone: '+49123456', location: 'Berlin, Germany', documentId: 'DE444', nationality: 'Germany', ageGroup: '50+' },
  { id: 'g4', companyId: 'stayos', name: 'Yuki Tanaka', email: 'yuki@example.com', phone: '+81999888', location: 'Tokyo, Japan', documentId: 'JP555', nationality: 'Japan', ageGroup: '26-35' },
];

export const INITIAL_BOOKINGS: Booking[] = [
  { id: 'b1', companyId: 'stayos', roomId: '2', guestId: 'g1', checkIn: '2024-05-20', checkOut: '2024-05-25', totalPrice: 400, status: 'checked-in' as const, guestsCount: 1, source: 'Direct' as const },
  { id: 'b2', companyId: 'stayos', roomId: '6', guestId: 'g2', checkIn: '2024-05-21', checkOut: '2024-05-28', totalPrice: 5950, status: 'checked-in' as const, guestsCount: 2, source: 'Booking.com' as const },
  { id: 'b3', companyId: 'stayos', roomId: '1', guestId: 'g3', checkIn: '2024-05-10', checkOut: '2024-05-15', totalPrice: 400, status: 'checked-out' as const, guestsCount: 1, source: 'Expedia' as const },
  { id: 'b4', companyId: 'stayos', roomId: '4', guestId: 'g4', checkIn: '2024-06-01', checkOut: '2024-06-05', totalPrice: 1000, status: 'confirmed' as const, guestsCount: 2, source: 'Airbnb' as const },
  { id: 'b5', companyId: 'stayos', roomId: '7', guestId: 'g1', checkIn: '2024-05-25', checkOut: '2024-05-30', totalPrice: 600, status: 'confirmed' as const, guestsCount: 2, source: 'Direct' as const },
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 't1',
    companyId: 'stayos',
    title: 'Deep cleaning Room 103',
    description: 'Full sanitized cleaning after check-out. Replace all linens and replenish mini-bar.',
    type: TaskType.CLEANING,
    priority: TaskPriority.HIGH,
    status: TaskStatus.IN_PROGRESS,
    roomId: '3',
    assignedStaffId: 's1',
    createdAt: new Date().toISOString()
  },
  {
    id: 't2',
    companyId: 'stayos',
    title: 'Fix AC in Room 202',
    description: 'Guest reported noise from the air conditioning unit during night time.',
    type: TaskType.MAINTENANCE,
    priority: TaskPriority.MEDIUM,
    status: TaskStatus.PENDING,
    roomId: '5',
    assignedStaffId: 's2',
    createdAt: new Date().toISOString()
  },
  {
    id: 't3',
    companyId: 'stayos',
    title: 'Welcome Kit Delivery',
    description: 'Deliver premium VIP welcome fruit basket and champagne to Presidential Villa.',
    type: TaskType.SERVICE,
    priority: TaskPriority.HIGH,
    status: TaskStatus.PENDING,
    roomId: '6',
    assignedStaffId: 's3',
    createdAt: new Date().toISOString()
  }
];

export const INITIAL_TEMPLATES: TaskTemplate[] = [
  {
    id: 'tpl1',
    name: 'Standard Departure Cleaning',
    title: 'Room Cleaning Checklist',
    description: 'Standard cleaning procedure: Strip linens, vacuum floors, sanitize bathroom, replenish amenities, and check for guest items.',
    type: TaskType.CLEANING,
    priority: TaskPriority.MEDIUM
  },
  {
    id: 'tpl2',
    name: 'VIP Welcome Package',
    title: 'New Guest Welcome Package',
    description: 'Arrange welcome card, fruit basket, and sparkling water in the room before arrival.',
    type: TaskType.SERVICE,
    priority: TaskPriority.HIGH
  },
  {
    id: 'tpl3',
    name: 'Routine AC Check',
    title: 'Maintenance: AC Routine Check',
    description: 'Inspect air filters, check refrigerant levels, and ensure thermostat calibration.',
    type: TaskType.MAINTENANCE,
    priority: TaskPriority.LOW
  }
];

export const INITIAL_CONSENT_RECORDS: ConsentRecord[] = [
  {
    id: 'cr1',
    guestId: 'g1',
    type: 'marketing_email' as any,
    granted: true,
    timestamp: '2026-05-01T10:00:00Z',
    source: 'check_in',
    expiryDate: '2027-05-01T10:00:00Z',
  },
  {
    id: 'cr2',
    guestId: 'g1',
    type: 'service_comms' as any,
    granted: true,
    timestamp: '2026-05-01T10:00:00Z',
    source: 'check_in',
  },
  {
    id: 'cr3',
    guestId: 'g2',
    type: 'marketing_email' as any,
    granted: false,
    timestamp: '2026-05-02T14:00:00Z',
    source: 'online',
  },
  {
    id: 'cr4',
    guestId: 'g2',
    type: 'data_processing' as any,
    granted: true,
    timestamp: '2026-05-02T14:00:00Z',
    source: 'online',
    expiryDate: '2027-05-02T14:00:00Z',
  },
  {
    id: 'cr5',
    guestId: 'g3',
    type: 'marketing_email' as any,
    granted: true,
    timestamp: '2026-04-10T09:00:00Z',
    source: 'check_in',
  },
  {
    id: 'cr6',
    guestId: 'g3',
    type: 'service_comms' as any,
    granted: true,
    timestamp: '2026-04-10T09:00:00Z',
    source: 'check_in',
  },
];

export const INITIAL_PRIVACY_REQUESTS: PrivacyRequest[] = [
  {
    id: 'pr1',
    guestId: 'g2',
    guestName: 'Jane Smith',
    type: 'access',
    status: 'open',
    requestedAt: '2026-05-10T14:00:00Z',
    notes: 'Guest requests a copy of all personal data held.',
  },
  {
    id: 'pr2',
    guestId: 'g4',
    guestName: 'Yuki Tanaka',
    type: 'erasure',
    status: 'in_progress',
    requestedAt: '2026-05-12T09:00:00Z',
    notes: 'Guest has checked out and requests full data erasure.',
  },
];

export const INITIAL_RETENTION_POLICIES: DataRetentionPolicy[] = [
  { id: 'rp1', dataType: 'guests', retentionDays: 730, autoPurge: true, description: 'Guest profiles retained 2 years after last stay' },
  { id: 'rp2', dataType: 'bookings', retentionDays: 365, autoPurge: true, description: 'Booking records retained 1 year' },
  { id: 'rp3', dataType: 'feedback', retentionDays: 730, autoPurge: false, description: 'Feedback retained 2 years for analytics' },
  { id: 'rp4', dataType: 'consent_records', retentionDays: 1095, autoPurge: true, description: 'Consent records retained 3 years (regulatory)' },
  { id: 'rp5', dataType: 'audit_logs', retentionDays: 1825, autoPurge: true, description: 'Audit logs retained 5 years (compliance)' },
];

export const INITIAL_FEEDBACK: Feedback[] = [
  {
    id: 'f1',
    bookingId: 'b3',
    guestId: 'g3',
    roomId: '1',
    rating: 5,
    comment: 'Wonderful stay! The Single Standard room was surprisingly spacious and quiet.',
    createdAt: '2024-05-16T10:00:00Z'
  },
  {
    id: 'f2',
    bookingId: 'b3',
    guestId: 'g3',
    roomId: '1',
    rating: 4,
    comment: 'Great service, but the breakfast options could be more varied.',
    createdAt: '2024-05-16T11:00:00Z'
  }
];
