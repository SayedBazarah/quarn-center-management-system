import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Branch } from '../../models/branch.schema';
import { Shift } from '../../models/shift.schema';
import { Course } from '../../models/course.schema';
import { Role } from '../../models/role.schema';
import { User } from '../../models/user.schema';
import { Student } from '../../models/student.schema';
import { Enrollment } from '../../models/enrollment.schema';
import { Gender, StudentStatus, DurationUnit, EnrollmentStatus } from '../../shared/enums';
import { HashService } from '../../shared/services/hash.service';

/**
 * Demo data seeder — populates branches, shifts, courses, staff users and a
 * spread of students so the dashboard UI has something to show. Idempotent:
 * every record is upserted by a natural key, so running it twice changes
 * nothing. Run with `npm run seed:demo` (or it runs after the core seed when
 * `SEED_DEMO=true`).
 */
@Injectable()
export class DemoSeedService {
  private readonly logger = new Logger(DemoSeedService.name);

  constructor(
    @InjectModel(Branch.name) private readonly branchModel: Model<Branch>,
    @InjectModel(Shift.name) private readonly shiftModel: Model<Shift>,
    @InjectModel(Course.name) private readonly courseModel: Model<Course>,
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<Enrollment>,
    private readonly hashService: HashService,
  ) {}

  async run(): Promise<void> {
    const branches = await this.seedBranches();
    const shifts = await this.seedShifts(branches);
    const courses = await this.seedCourses();
    const { admins, teachers } = await this.seedStaff(branches);
    await this.seedStudents({ branches, shifts, courses, admins, teachers });
    await this.seedEnrollments({ admins, teachers });
    this.logger.log('Demo data seeded');
  }

  private async upsert<T>(
    model: Model<T>,
    filter: Record<string, unknown>,
    doc: Record<string, unknown>,
  ): Promise<T> {
    return model
      .findOneAndUpdate(
        filter,
        { $setOnInsert: doc },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .lean() as Promise<T>;
  }

  /**
   * Upserts a staff user but RECONCILES branch assignments on every run (`$set`),
   * while preserving the rest (name, hashed password, role) on re-run
   * (`$setOnInsert`). Plain `upsert` only sets on insert, so a change to a
   * seeded staff member's branches would never reach an existing demo DB.
   * `insertDoc` must not contain `branchIds` (it lives in `$set`).
   */
  private async upsertStaff(
    username: string,
    insertDoc: Record<string, unknown>,
    branchIds: Types.ObjectId[],
  ): Promise<User & { _id: Types.ObjectId }> {
    const doc = await this.userModel
      .findOneAndUpdate(
        { username },
        { $setOnInsert: insertDoc, $set: { branchIds } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .lean();
    return doc as unknown as User & { _id: Types.ObjectId };
  }

  private async seedBranches() {
    const defs = [
      { name: 'Main Branch', address: '12 Al-Azhar St, Cairo', phone: '+20 2 1000 0001' },
      { name: 'East Branch', address: '88 Nasr Rd, Cairo', phone: '+20 2 1000 0002' },
    ];
    const branches = await Promise.all(
      defs.map((d) => this.upsert(this.branchModel, { name: d.name }, { ...d, isActive: true })),
    );
    this.logger.log(`Branches: ${branches.length}`);
    return branches as Array<Branch & { _id: Types.ObjectId }>;
  }

  private async seedShifts(branches: Array<Branch & { _id: Types.ObjectId }>) {
    const perBranch = [
      { name: 'Morning', startTime: '08:00', endTime: '11:00', registrationFee: 200, subscriptionFee: 300 },
      { name: 'Afternoon', startTime: '13:00', endTime: '16:00', registrationFee: 200, subscriptionFee: 350 },
      { name: 'Evening', startTime: '18:00', endTime: '21:00', registrationFee: 250, subscriptionFee: 400 },
    ];
    const shifts: Array<Shift & { _id: Types.ObjectId }> = [];
    for (const branch of branches) {
      for (const s of perBranch) {
        const shift = await this.upsert(
          this.shiftModel,
          { branchId: branch._id, name: s.name },
          { ...s, branchId: branch._id, isActive: true },
        );
        shifts.push(shift as Shift & { _id: Types.ObjectId });
      }
    }
    this.logger.log(`Shifts: ${shifts.length}`);
    return shifts;
  }

  private async seedCourses() {
    // Some entries are complete "levels" (isLevel), the rest are plain courses.
    const defs = [
      { name: 'Noorani Qaida', duration: 3, durationUnit: DurationUnit.MONTH, price: 0, order: 1, isLevel: true },
      { name: 'Tajweed', duration: 6, durationUnit: DurationUnit.MONTH, price: 500, order: 2, isLevel: false },
      { name: 'Hifz (Memorization)', duration: 24, durationUnit: DurationUnit.MONTH, price: 800, order: 3, isLevel: true },
      { name: 'Tafsir', duration: 12, durationUnit: DurationUnit.MONTH, price: 600, order: 4, isLevel: false },
    ];
    const courses = await Promise.all(
      defs.map((d) => this.upsert(this.courseModel, { name: d.name }, { ...d, isActive: true })),
    );
    this.logger.log(`Courses: ${courses.length}`);
    return courses as Array<Course & { _id: Types.ObjectId }>;
  }

  private async seedStaff(branches: Array<Branch & { _id: Types.ObjectId }>) {
    const adminRole = await this.roleModel.findOne({ name: 'Admin' }).lean();
    const teacherRole = await this.roleModel.findOne({ name: 'Teacher' }).lean();
    const supervisorRole = await this.roleModel.findOne({ name: 'Supervisor' }).lean();
    const accountantRole = await this.roleModel.findOne({ name: 'Accountant' }).lean();
    if (!adminRole || !teacherRole) {
      throw new Error('Core roles not seeded yet — run the app once (or `npm run seed`) first.');
    }

    const password = await this.hashService.hash('ChangeMe123!');

    const adminDefs = [
      { name: 'Ahmed Hassan', username: 'admin.ahmed', email: 'ahmed.admin@quran.test', phone: '+20 100 111 2233', gender: Gender.MALE },
      { name: 'Mona Saleh', username: 'admin.mona', email: 'mona.admin@quran.test', phone: '+20 100 222 3344', gender: Gender.FEMALE },
    ];
    const teacherDefs = [
      { name: 'Sheikh Yusuf Ali', username: 'teacher.yusuf', email: 'yusuf.t@quran.test', phone: '+20 101 333 4455', gender: Gender.MALE },
      { name: 'Sheikh Omar Farouk', username: 'teacher.omar', email: 'omar.t@quran.test', phone: '+20 101 444 5566', gender: Gender.MALE },
      { name: 'Aisha Rahman', username: 'teacher.aisha', email: 'aisha.t@quran.test', phone: '+20 101 555 6677', gender: Gender.FEMALE },
    ];

    // Branch-specific staff so the branch-scoped enroll dropdowns visibly differ:
    // each admin/teacher works in one branch (Ahmed → Main, Mona → East, etc.).
    const admins = await Promise.all(
      adminDefs.map((d, i) =>
        this.upsertStaff(
          d.username,
          { ...d, password, roleId: adminRole._id, isActive: true },
          [branches[i % branches.length]._id],
        ),
      ),
    );
    const teachers = await Promise.all(
      teacherDefs.map((d, i) =>
        this.upsertStaff(
          d.username,
          { ...d, password, roleId: teacherRole._id, isActive: true },
          [branches[i % branches.length]._id],
        ),
      ),
    );

    // The supervisor works in the Main branch so their pending students/
    // enrollments are branch-scoped, and Main-branch admins can approve them.
    if (supervisorRole) {
      await this.upsertStaff(
        'supervisor.karim',
        {
          name: 'Karim Adel',
          username: 'supervisor.karim',
          email: 'karim.s@quran.test',
          phone: '+20 102 666 7788',
          gender: Gender.MALE,
          password,
          roleId: supervisorRole._id,
          isActive: true,
        },
        [branches[0]._id],
      );
    }
    // An accountant rounds out the role variety (and an inactive account).
    if (accountantRole) {
      await this.upsert(
        this.userModel,
        { username: 'accountant.layla' },
        {
          name: 'Layla Mostafa',
          username: 'accountant.layla',
          email: 'layla.a@quran.test',
          phone: '+20 103 777 8899',
          gender: Gender.FEMALE,
          isActive: false,
          password,
          roleId: accountantRole._id,
          branchIds: [],
        },
      );
    }

    this.logger.log(`Staff: ${admins.length} admins, ${teachers.length} teachers, +supervisor/accountant`);
    return {
      admins: admins as Array<User & { _id: Types.ObjectId }>,
      teachers: teachers as Array<User & { _id: Types.ObjectId }>,
    };
  }

  private async seedStudents(ctx: {
    branches: Array<Branch & { _id: Types.ObjectId }>;
    shifts: Array<Shift & { _id: Types.ObjectId }>;
    courses: Array<Course & { _id: Types.ObjectId }>;
    admins: Array<User & { _id: Types.ObjectId }>;
    teachers: Array<User & { _id: Types.ObjectId }>;
  }) {
    const { branches, shifts, courses, admins, teachers } = ctx;
    const shiftsOf = (branchId: Types.ObjectId) =>
      shifts.filter((s) => String(s.branchId) === String(branchId));
    const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

    // Pending/rejected students are attributed to the supervisor (front-desk
    // registers them), so the supervisor can demo resubmitting their rejected ones.
    const supervisor = await this.userModel
      .findOne({ username: 'supervisor.karim' })
      .select('_id')
      .lean();
    const supervisorId = (supervisor?._id ?? admins[0]._id) as Types.ObjectId;

    const firstNames = ['Bilal', 'Khalid', 'Hamza', 'Layla', 'Fatima', 'Zaid', 'Sara', 'Idris', 'Maryam', 'Tariq', 'Nour', 'Anas', 'Huda', 'Salma', 'Yahya', 'Ibrahim', 'Asma', 'Saad'];
    const lastNames = ['Mansour', 'Khalil', 'Naser', 'Saeed', 'Fahmy', 'Gaber', 'Shukri', 'Habib', 'Adel', 'Rashed'];

    const defs = firstNames.map((first, i) => {
      const branch = branches[i % branches.length];
      const branchShifts = shiftsOf(branch._id);
      const shift = branchShifts[i % branchShifts.length];
      const gender: Gender = ['Layla', 'Fatima', 'Sara', 'Maryam', 'Nour', 'Huda', 'Salma', 'Asma'].includes(first)
        ? Gender.FEMALE
        : Gender.MALE;
      // Spread statuses across the set.
      const statusCycle = [
        StudentStatus.ACTIVE,
        StudentStatus.ACTIVE,
        StudentStatus.PENDING,
        StudentStatus.ACTIVE,
        StudentStatus.GRADUATED,
        StudentStatus.PENDING,
        StudentStatus.DROPOUT,
        StudentStatus.ACTIVE,
        StudentStatus.REJECTED,
      ];
      const status = statusCycle[i % statusCycle.length];
      return {
        name: `${first} ${lastNames[i % lastNames.length]}`,
        phone: `+20 12${i.toString().padStart(1, '0')} ${(1000 + i * 7).toString()} ${(2000 + i * 3).toString()}`,
        email: `${first.toLowerCase()}.${i}@student.test`,
        nationalId: `298${(10000000 + i * 13577).toString()}`,
        gender,
        birthDate: new Date(2008 - (i % 12), i % 12, 1 + (i % 27)),
        address: `${10 + i} ${branch.name} area, Cairo`,
        status,
        branchId: branch._id,
        shiftId: shift._id,
        courseId: courses[i % courses.length]._id,
        parentName: `${lastNames[(i + 1) % lastNames.length]} family`,
        parentPhone: `+20 122 ${(3000 + i).toString()} ${(4000 + i).toString()}`,
        registrationFeePaid: status === StudentStatus.ACTIVE || status === StudentStatus.GRADUATED,
        // Lifecycle fields drive the Logs tab.
        ...(status === StudentStatus.ACTIVE || status === StudentStatus.GRADUATED
          ? { acceptedBy: admins[i % admins.length]._id, acceptedAt: daysAgo(60 - i) }
          : {}),
        ...(status === StudentStatus.GRADUATED ? { graduatedAt: daysAgo(5) } : {}),
        ...(status === StudentStatus.REJECTED
          ? { rejectedBy: admins[i % admins.length]._id, rejectedAt: daysAgo(30 - i), rejectionReason: 'Incomplete documents' }
          : {}),
        ...(status === StudentStatus.DROPOUT
          ? {
              fired: true,
              firedBy: admins[i % admins.length]._id,
              firedAt: daysAgo(15),
              fireReason: 'Repeated absence',
              acceptedBy: admins[i % admins.length]._id,
              acceptedAt: daysAgo(90),
            }
          : {}),
        createdBy:
          status === StudentStatus.PENDING || status === StudentStatus.REJECTED
            ? supervisorId
            : admins[i % admins.length]._id,
      };
    });

    let created = 0;
    for (const def of defs) {
      const res = await this.studentModel.updateOne(
        { nationalId: def.nationalId },
        { $setOnInsert: def },
        { upsert: true },
      );
      if (res.upsertedCount) created += 1;
    }
    this.logger.log(`Students: ${defs.length} total (${created} newly created)`);
  }

  /** Enroll active/graduated students in their course, with a per-enrollment admin + teacher. */
  private async seedEnrollments(ctx: {
    admins: Array<User & { _id: Types.ObjectId }>;
    teachers: Array<User & { _id: Types.ObjectId }>;
  }) {
    const { admins, teachers } = ctx;
    const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

    // Attribute the demo "awaiting approval" items to the supervisor.
    const supervisor = await this.userModel
      .findOne({ username: 'supervisor.karim' })
      .select('_id')
      .lean();
    const supervisorId = (supervisor?._id ?? admins[0]._id) as Types.ObjectId;

    const students = await this.studentModel
      .find({
        status: { $in: [StudentStatus.ACTIVE, StudentStatus.GRADUATED] },
        courseId: { $ne: null },
      })
      .select('courseId status')
      .lean();

    let created = 0;
    let activeSeen = 0;
    for (let i = 0; i < students.length; i += 1) {
      const student = students[i] as any;
      const graduated = student.status === StudentStatus.GRADUATED;
      const adminId = admins[i % admins.length]._id;
      const teacherId = teachers[i % teachers.length]._id;

      // Seed the Approvals → Enrollments tab with realistic items: the first
      // active student's enrollment is left PENDING (as if the supervisor just
      // created it), and the second carries a supervisor-requested teacher change.
      let status: string = graduated ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE;
      let createdBy: Types.ObjectId = adminId;
      let pendingChange: Record<string, unknown> | undefined;
      if (!graduated) {
        activeSeen += 1;
        if (activeSeen === 1) {
          status = EnrollmentStatus.PENDING;
          createdBy = supervisorId;
        } else if (activeSeen === 2) {
          pendingChange = {
            adminId,
            teacherId: teachers[(i + 1) % teachers.length]._id,
            requestedBy: supervisorId,
            requestedAt: daysAgo(1),
          };
        }
      }

      const doc: Record<string, unknown> = {
        studentId: student._id,
        courseId: student.courseId,
        status,
        startDate: daysAgo(20 + (i % 25)),
        adminId,
        teacherId,
        createdBy,
      };
      if (pendingChange) doc.pendingChange = pendingChange;

      const res = await this.enrollmentModel.updateOne(
        { studentId: student._id, courseId: student.courseId },
        { $setOnInsert: doc },
        { upsert: true },
      );
      if (res.upsertedCount) created += 1;
    }
    this.logger.log(`Enrollments: ${students.length} eligible (${created} newly created)`);
  }
}
