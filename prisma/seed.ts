import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting ShuleRide database seed with Stages & Verification Methods...');

  // 1. Clean existing records
  await prisma.scanLog.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.student.deleteMany();
  await prisma.bus.deleteMany();
  await prisma.school.deleteMany();

  console.log('🧹 Cleaned existing database tables.');

  // 2. Create School Tenant
  const school = await prisma.school.create({
    data: {
      id: 'juja-prep-academy',
      name: 'Juja Preparatory Academy',
      paybillNumber: '247247',
      smsBalance: 1450,
      latitude: -1.1025,
      longitude: 37.0145,
      address: 'Juja, Kiambu County',
    },
  });
  console.log(`🏫 Created School: ${school.name} (ID: ${school.id})`);

  // 3. Create Buses with Assistant / Conductor profiles
  const bus1 = await prisma.bus.create({
    data: {
      id: 'bus-thika-ruiru-01',
      schoolId: school.id,
      plateNumber: 'KDD 450Y',
      routeName: 'Thika Road - Ruiru - Juja Route',
      capacity: 33,
      assistantName: 'Wanjiku Mwangi (Conductor)',
      assistantPhone: '+254712345678',
    },
  });

  const bus2 = await prisma.bus.create({
    data: {
      id: 'bus-kiambu-kasarani-02',
      schoolId: school.id,
      plateNumber: 'KCT 892M',
      routeName: 'Kiambu Road - Kasarani Express Route',
      capacity: 29,
      assistantName: 'Otieno Juma (Conductor)',
      assistantPhone: '+254722987654',
    },
  });
  console.log(`🚌 Created 2 Buses: ${bus1.plateNumber} and ${bus2.plateNumber}`);

  // 4. Create 10 Students with specific pickup_stage
  const studentsData = [
    // Bus 1: Thika Road - Ruiru
    {
      schoolId: school.id,
      busId: bus1.id,
      admNumber: 'JPA-2024-001',
      fullName: 'Kevin Kamau Mwangi',
      grade: 'Grade 4 East',
      pickupStage: 'Stage 1: Ruiru Bypass Junction',
      parentName: 'Faith Mwangi',
      parentPhone: '+254711223344',
      qrToken: 'QR-JPA-001-KMM',
      transportFeeStatus: 'PAID',
      photoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=250&h=250&fit=crop',
    },
    {
      schoolId: school.id,
      busId: bus1.id,
      admNumber: 'JPA-2024-002',
      fullName: 'Amina Wangari Hassan',
      grade: 'Grade 3 North',
      pickupStage: 'Stage 1: Ruiru Bypass Junction',
      parentName: 'Hassan Omar',
      parentPhone: '+254722334455',
      qrToken: 'QR-JPA-002-AWH',
      transportFeeStatus: 'PAID',
      photoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=250&h=250&fit=crop',
    },
    {
      schoolId: school.id,
      busId: bus1.id,
      admNumber: 'JPA-2024-003',
      fullName: 'Brian Kiprop Cheruiyot',
      grade: 'Grade 5 West',
      pickupStage: 'Stage 2: Kimbo Stage',
      parentName: 'Daniel Cheruiyot',
      parentPhone: '+254733445566',
      qrToken: 'QR-JPA-003-BKC',
      transportFeeStatus: 'PARTIAL',
      photoUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=250&h=250&fit=crop',
    },
    {
      // 3-Strike Candidate: Lost tag, logged manually 3 days in a row!
      schoolId: school.id,
      busId: bus1.id,
      admNumber: 'JPA-2024-004',
      fullName: 'Zawadi Wambui Njeri',
      grade: 'Grade 2 South',
      pickupStage: 'Stage 2: Kimbo Stage',
      parentName: 'Grace Njeri',
      parentPhone: '+254799556677',
      qrToken: 'QR-JPA-004-ZWN',
      transportFeeStatus: 'ARREARS',
      photoUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=250&h=250&fit=crop',
    },
    {
      schoolId: school.id,
      busId: bus1.id,
      admNumber: 'JPA-2024-005',
      fullName: 'Ian Baraka Otieno',
      grade: 'Grade 6 Blue',
      pickupStage: 'Stage 3: Toll Station',
      parentName: 'Peter Otieno',
      parentPhone: '+254701234567',
      qrToken: 'QR-JPA-005-IBO',
      transportFeeStatus: 'PAID',
      photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&h=250&fit=crop',
    },
    {
      schoolId: school.id,
      busId: bus1.id,
      admNumber: 'JPA-2024-006',
      fullName: 'Precious Muthoni Kariuki',
      grade: 'PP2 Yellow',
      pickupStage: 'Stage 4: Juja Flyover',
      parentName: 'Beatrice Kariuki',
      parentPhone: '+254714567890',
      qrToken: 'QR-JPA-006-PMK',
      transportFeeStatus: 'PAID',
      photoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=250&h=250&fit=crop',
    },
    // Bus 2: Kiambu - Kasarani
    {
      schoolId: school.id,
      busId: bus2.id,
      admNumber: 'JPA-2024-007',
      fullName: 'Emmanuel Kibet Koech',
      grade: 'Grade 4 Red',
      pickupStage: 'Stage 1: Ridgeways Mall',
      parentName: 'Hillary Koech',
      parentPhone: '+254728901234',
      qrToken: 'QR-JPA-007-EKK',
      transportFeeStatus: 'PAID',
      photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=250&h=250&fit=crop',
    },
    {
      schoolId: school.id,
      busId: bus2.id,
      admNumber: 'JPA-2024-008',
      fullName: 'Stacy Akinyi Odhiambo',
      grade: 'Grade 1 Green',
      pickupStage: 'Stage 2: Kasarani Seasons',
      parentName: 'Cynthia Odhiambo',
      parentPhone: '+254790123456',
      qrToken: 'QR-JPA-008-SAO',
      transportFeeStatus: 'PARTIAL',
      photoUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=250&h=250&fit=crop',
    },
    {
      schoolId: school.id,
      busId: bus2.id,
      admNumber: 'JPA-2024-009',
      fullName: 'Trevor Kiptoo Korir',
      grade: 'Grade 5 East',
      pickupStage: 'Stage 2: Kasarani Seasons',
      parentName: 'Victor Korir',
      parentPhone: '+254718293041',
      qrToken: 'QR-JPA-009-TKK',
      transportFeeStatus: 'PAID',
      photoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=250&h=250&fit=crop',
    },
    {
      schoolId: school.id,
      busId: bus2.id,
      admNumber: 'JPA-2024-010',
      fullName: 'Shanice Makena Mutua',
      grade: 'Grade 3 Blue',
      pickupStage: 'Stage 3: Clayworks Roundabout',
      parentName: 'Mercy Mutua',
      parentPhone: '+254110345678',
      qrToken: 'QR-JPA-010-SMM',
      transportFeeStatus: 'ARREARS',
      photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&h=250&fit=crop',
    },
  ];

  const createdStudents = [];
  for (const s of studentsData) {
    const student = await prisma.student.create({ data: s });
    createdStudents.push(student);
  }
  console.log(`🎒 Created ${createdStudents.length} Students with Stages & QR tokens.`);

  // 5. Create Historical Trips for 3-Day Forgotten Tag Tracking
  // Day 1 (2 days ago)
  const tripDay1 = await prisma.trip.create({
    data: {
      id: 'trip-history-day1',
      schoolId: school.id,
      busId: bus1.id,
      tripType: 'MORNING_PICKUP',
      status: 'COMPLETED',
      startedAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
      endedAt: new Date(Date.now() - 47 * 60 * 60 * 1000),
    },
  });

  // Day 2 (yesterday)
  const tripDay2 = await prisma.trip.create({
    data: {
      id: 'trip-history-day2',
      schoolId: school.id,
      busId: bus1.id,
      tripType: 'MORNING_PICKUP',
      status: 'COMPLETED',
      startedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      endedAt: new Date(Date.now() - 23 * 60 * 60 * 1000),
    },
  });

  // Today active trip
  const morningTrip = await prisma.trip.create({
    data: {
      id: 'trip-morning-today-01',
      schoolId: school.id,
      busId: bus1.id,
      tripType: 'MORNING_PICKUP',
      status: 'ACTIVE',
      startedAt: new Date(Date.now() - 45 * 60 * 1000),
    },
  });
  console.log(`🛣️ Created Historical & Active Trips for Bus ${bus1.plateNumber}`);

  // 6. Create Scan Logs demonstrating:
  // - Zawadi Wambui Njeri has MANUAL_ROSTER on Day 1, Day 2, and Today (3 Strikes!)
  // - Other students logged with QR_SCAN
  const historicalScans = [
    // Day 1: Zawadi logged MANUAL_ROSTER
    {
      tripId: tripDay1.id,
      studentId: createdStudents[3].id, // Zawadi
      action: 'BOARDED',
      verificationMethod: 'MANUAL_ROSTER',
      scannedAt: new Date(Date.now() - 48 * 60 * 60 * 1000 + 15 * 60 * 1000),
      gpsLat: -1.1345,
      gpsLng: 36.9741,
      smsSentStatus: 'SENT',
      smsMessage: `ShuleRide Alert: Dear Grace Njeri, your child Zawadi Wambui Njeri (Adm: JPA-2024-004) has safely BOARDED School Bus KDD 450Y. (Note: Logged manually by conductor - please ensure student carries their Smart Tag tomorrow)`,
    },
    // Day 2: Zawadi logged MANUAL_ROSTER again
    {
      tripId: tripDay2.id,
      studentId: createdStudents[3].id, // Zawadi
      action: 'BOARDED',
      verificationMethod: 'MANUAL_ROSTER',
      scannedAt: new Date(Date.now() - 24 * 60 * 60 * 1000 + 20 * 60 * 1000),
      gpsLat: -1.1345,
      gpsLng: 36.9741,
      smsSentStatus: 'SENT',
      smsMessage: `ShuleRide Alert: Dear Grace Njeri, your child Zawadi Wambui Njeri (Adm: JPA-2024-004) has safely BOARDED School Bus KDD 450Y. (Note: Logged manually by conductor - please ensure student carries their Smart Tag tomorrow)`,
    },
    // Today: Zawadi logged MANUAL_ROSTER (Strike 3!)
    {
      tripId: morningTrip.id,
      studentId: createdStudents[3].id, // Zawadi
      action: 'BOARDED',
      verificationMethod: 'MANUAL_ROSTER',
      scannedAt: new Date(Date.now() - 20 * 60 * 1000),
      gpsLat: -1.1345,
      gpsLng: 36.9741,
      smsSentStatus: 'SENT',
      smsMessage: `ShuleRide Alert: Dear Grace Njeri, your child Zawadi Wambui Njeri (Adm: JPA-2024-004) has safely BOARDED School Bus KDD 450Y. (Note: Logged manually by conductor - please ensure student carries their Smart Tag tomorrow)`,
    },
    // Today: Kevin Kamau via QR_SCAN
    {
      tripId: morningTrip.id,
      studentId: createdStudents[0].id,
      action: 'BOARDED',
      verificationMethod: 'QR_SCAN',
      scannedAt: new Date(Date.now() - 35 * 60 * 1000),
      gpsLat: -1.1468,
      gpsLng: 36.9612,
      smsSentStatus: 'SENT',
      smsMessage: `ShuleRide Alert: Dear Faith Mwangi, your child Kevin Kamau Mwangi (Adm: JPA-2024-001) has safely BOARDED School Bus KDD 450Y at 06:42 AM near Ruiru Bypass. Safe journey!`,
    },
    // Today: Amina Wangari via QR_SCAN
    {
      tripId: morningTrip.id,
      studentId: createdStudents[1].id,
      action: 'BOARDED',
      verificationMethod: 'QR_SCAN',
      scannedAt: new Date(Date.now() - 25 * 60 * 1000),
      gpsLat: -1.1345,
      gpsLng: 36.9741,
      smsSentStatus: 'SENT',
      smsMessage: `ShuleRide Alert: Dear Hassan Omar, your child Amina Wangari Hassan (Adm: JPA-2024-002) has safely BOARDED School Bus KDD 450Y at 06:52 AM near Kimbo Stage. Safe journey!`,
    },
  ];

  for (const scan of historicalScans) {
    await prisma.scanLog.create({ data: scan });
  }
  console.log(`📱 Seeded ${historicalScans.length} Scan Logs with QR_SCAN and 3-Strike MANUAL_ROSTER history.`);

  console.log('✅ ShuleRide database re-seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
