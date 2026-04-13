
Object.defineProperty(exports, "__esModule", { value: true });

const {
  Decimal,
  objectEnumValues,
  makeStrictEnum,
  Public,
  getRuntime,
  skip
} = require('./runtime/index-browser.js')


const Prisma = {}

exports.Prisma = Prisma
exports.$Enums = {}

/**
 * Prisma Client JS version: 5.22.0
 * Query Engine version: 605197351a3c8bdd595af2d2a9bc3025bca48ea2
 */
Prisma.prismaVersion = {
  client: "5.22.0",
  engine: "605197351a3c8bdd595af2d2a9bc3025bca48ea2"
}

Prisma.PrismaClientKnownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientKnownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)};
Prisma.PrismaClientUnknownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientUnknownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientRustPanicError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientRustPanicError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientInitializationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientInitializationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientValidationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientValidationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.NotFoundError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`NotFoundError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.Decimal = Decimal

/**
 * Re-export of sql-template-tag
 */
Prisma.sql = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`sqltag is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.empty = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`empty is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.join = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`join is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.raw = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`raw is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.validator = Public.validator

/**
* Extensions
*/
Prisma.getExtensionContext = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.getExtensionContext is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.defineExtension = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.defineExtension is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}

/**
 * Shorthand utilities for JSON filtering
 */
Prisma.DbNull = objectEnumValues.instances.DbNull
Prisma.JsonNull = objectEnumValues.instances.JsonNull
Prisma.AnyNull = objectEnumValues.instances.AnyNull

Prisma.NullTypes = {
  DbNull: objectEnumValues.classes.DbNull,
  JsonNull: objectEnumValues.classes.JsonNull,
  AnyNull: objectEnumValues.classes.AnyNull
}



/**
 * Enums
 */

exports.Prisma.TransactionIsolationLevel = makeStrictEnum({
  ReadUncommitted: 'ReadUncommitted',
  ReadCommitted: 'ReadCommitted',
  RepeatableRead: 'RepeatableRead',
  Serializable: 'Serializable'
});

exports.Prisma.ClassScalarFieldEnum = {
  id: 'id',
  name: 'name',
  schoolLevelId: 'schoolLevelId',
  majorId: 'majorId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AcademicyearScalarFieldEnum = {
  id: 'id',
  name: 'name',
  isActive: 'isActive'
};

exports.Prisma.AttendanceScalarFieldEnum = {
  id: 'id',
  studentId: 'studentId',
  date: 'date',
  checkIn: 'checkIn',
  checkOut: 'checkOut',
  status: 'status',
  locationLat: 'locationLat',
  locationLng: 'locationLng',
  photoUrl: 'photoUrl',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.BillScalarFieldEnum = {
  id: 'id',
  studentId: 'studentId',
  semesterId: 'semesterId',
  title: 'title',
  amount: 'amount',
  paidAmount: 'paidAmount',
  status: 'status',
  type: 'type',
  dueDate: 'dueDate',
  createdAt: 'createdAt',
  saleId: 'saleId'
};

exports.Prisma.BosfundScalarFieldEnum = {
  id: 'id',
  amount: 'amount',
  receivedDate: 'receivedDate',
  stage: 'stage',
  academicYearId: 'academicYearId',
  description: 'description',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.FeedefinitionScalarFieldEnum = {
  id: 'id',
  name: 'name',
  amount: 'amount',
  schoolLevelId: 'schoolLevelId',
  academicYearId: 'academicYearId',
  type: 'type',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LessonattendanceScalarFieldEnum = {
  id: 'id',
  scheduleId: 'scheduleId',
  studentId: 'studentId',
  date: 'date',
  status: 'status',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.MajorScalarFieldEnum = {
  id: 'id',
  name: 'name',
  code: 'code',
  description: 'description',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PermissionScalarFieldEnum = {
  id: 'id',
  name: 'name',
  description: 'description',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ProductScalarFieldEnum = {
  id: 'id',
  name: 'name',
  sku: 'sku',
  category: 'category',
  price: 'price',
  stock: 'stock',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PurchasedetailScalarFieldEnum = {
  id: 'id',
  purchaseTransactionId: 'purchaseTransactionId',
  productId: 'productId',
  quantity: 'quantity',
  costPrice: 'costPrice',
  subtotal: 'subtotal'
};

exports.Prisma.PurchasetransactionScalarFieldEnum = {
  id: 'id',
  supplierId: 'supplierId',
  totalAmount: 'totalAmount',
  paidAmount: 'paidAmount',
  remainingAmount: 'remainingAmount',
  status: 'status',
  date: 'date',
  expenseId: 'expenseId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.RoleScalarFieldEnum = {
  id: 'id',
  name: 'name',
  description: 'description',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  dashboardLayout: 'dashboardLayout'
};

exports.Prisma.RombelScalarFieldEnum = {
  id: 'id',
  name: 'name',
  classId: 'classId',
  semesterId: 'semesterId',
  majorId: 'majorId',
  homeroomTeacherId: 'homeroomTeacherId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SaleScalarFieldEnum = {
  id: 'id',
  studentId: 'studentId',
  customerName: 'customerName',
  totalAmount: 'totalAmount',
  paymentMethod: 'paymentMethod',
  date: 'date',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SaledetailScalarFieldEnum = {
  id: 'id',
  saleId: 'saleId',
  productId: 'productId',
  quantity: 'quantity',
  price: 'price',
  subtotal: 'subtotal'
};

exports.Prisma.ScheduleScalarFieldEnum = {
  id: 'id',
  rombelId: 'rombelId',
  subjectId: 'subjectId',
  dayOfWeek: 'dayOfWeek',
  startTime: 'startTime',
  endTime: 'endTime',
  teacherId: 'teacherId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SchoollevelScalarFieldEnum = {
  id: 'id',
  name: 'name',
  description: 'description',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SchoolprofileScalarFieldEnum = {
  id: 'id',
  name: 'name',
  address: 'address',
  village: 'village',
  district: 'district',
  city: 'city',
  province: 'province',
  phone: 'phone',
  email: 'email',
  website: 'website',
  logo: 'logo',
  updatedAt: 'updatedAt',
  latitude: 'latitude',
  longitude: 'longitude',
  radius: 'radius',
  bankAccountName: 'bankAccountName',
  bankAccountNumber: 'bankAccountNumber',
  bankName: 'bankName',
  enableBankTransfer: 'enableBankTransfer',
  enableCash: 'enableCash',
  enableSavings: 'enableSavings',
  enableMidtrans: 'enableMidtrans',
  midtransClientKey: 'midtransClientKey',
  midtransServerKey: 'midtransServerKey',
  offDays: 'offDays',
  waNumber: 'waNumber',
  waStatus: 'waStatus'
};

exports.Prisma.SemesterScalarFieldEnum = {
  id: 'id',
  name: 'name',
  academicYearId: 'academicYearId',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.StudentScalarFieldEnum = {
  id: 'id',
  nis: 'nis',
  nisn: 'nisn',
  name: 'name',
  gender: 'gender',
  pob: 'pob',
  dob: 'dob',
  religion: 'religion',
  nationality: 'nationality',
  address: 'address',
  phone: 'phone',
  email: 'email',
  fatherName: 'fatherName',
  motherName: 'motherName',
  guardianName: 'guardianName',
  parentJob: 'parentJob',
  parentPhone: 'parentPhone',
  parentAddress: 'parentAddress',
  bloodType: 'bloodType',
  healthHistory: 'healthHistory',
  photo: 'photo',
  rombelId: 'rombelId',
  academicYearId: 'academicYearId',
  userId: 'userId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  savingsBalance: 'savingsBalance',
  pureSavingsBalance: 'pureSavingsBalance',
  bio: 'bio',
  coverPhoto: 'coverPhoto',
  publishActivities: 'publishActivities',
  publishProfile: 'publishProfile',
  showFamily: 'showFamily'
};

exports.Prisma.Pure_savings_transactionScalarFieldEnum = {
  id: 'id',
  studentId: 'studentId',
  amount: 'amount',
  type: 'type',
  description: 'description',
  date: 'date',
  referenceNumber: 'referenceNumber',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.Student_activityScalarFieldEnum = {
  id: 'id',
  studentId: 'studentId',
  photoUrl: 'photoUrl',
  caption: 'caption',
  date: 'date',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  location: 'location',
  type: 'type',
  teacherId: 'teacherId',
  isArchived: 'isArchived',
  isRead: 'isRead'
};

exports.Prisma.Student_activity_viewScalarFieldEnum = {
  id: 'id',
  activityId: 'activityId',
  studentId: 'studentId',
  viewedAt: 'viewedAt'
};

exports.Prisma.Student_activity_likeScalarFieldEnum = {
  id: 'id',
  activityId: 'activityId',
  userId: 'userId',
  createdAt: 'createdAt'
};

exports.Prisma.Student_activity_commentScalarFieldEnum = {
  id: 'id',
  activityId: 'activityId',
  userId: 'userId',
  content: 'content',
  createdAt: 'createdAt'
};

exports.Prisma.StudenthistoryScalarFieldEnum = {
  id: 'id',
  studentId: 'studentId',
  rombelId: 'rombelId',
  academicYearId: 'academicYearId',
  semesterId: 'semesterId',
  startDate: 'startDate',
  endDate: 'endDate',
  createdAt: 'createdAt'
};

exports.Prisma.SubjectScalarFieldEnum = {
  id: 'id',
  name: 'name',
  code: 'code',
  description: 'description',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.Exam_packageScalarFieldEnum = {
  id: 'id',
  title: 'title',
  description: 'description',
  subjectId: 'subjectId',
  teacherId: 'teacherId',
  schoolLevelId: 'schoolLevelId',
  grade: 'grade',
  academicYearId: 'academicYearId',
  semesterId: 'semesterId',
  passingGrade: 'passingGrade',
  pgCount: 'pgCount',
  essayCount: 'essayCount',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  essayWeight: 'essayWeight',
  pgWeight: 'pgWeight'
};

exports.Prisma.QuestionScalarFieldEnum = {
  id: 'id',
  packageId: 'packageId',
  text: 'text',
  mediaUrl: 'mediaUrl',
  mediaType: 'mediaType',
  type: 'type',
  options: 'options',
  correctAnswer: 'correctAnswer',
  weight: 'weight',
  order: 'order',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.Exam_sessionScalarFieldEnum = {
  id: 'id',
  name: 'name',
  packageId: 'packageId',
  academicYearId: 'academicYearId',
  semesterId: 'semesterId',
  startTime: 'startTime',
  endTime: 'endTime',
  duration: 'duration',
  isRandom: 'isRandom',
  status: 'status',
  proctor1Id: 'proctor1Id',
  proctor2Id: 'proctor2Id',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.Exam_session_rombelScalarFieldEnum = {
  id: 'id',
  sessionId: 'sessionId',
  rombelId: 'rombelId'
};

exports.Prisma.Exam_participationScalarFieldEnum = {
  id: 'id',
  sessionId: 'sessionId',
  studentId: 'studentId',
  status: 'status',
  score: 'score',
  selfieUrl: 'selfieUrl',
  startedAt: 'startedAt',
  finishedAt: 'finishedAt',
  lastActive: 'lastActive',
  tabFocusCount: 'tabFocusCount',
  isBlocked: 'isBlocked',
  resetCount: 'resetCount',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.Student_answerScalarFieldEnum = {
  id: 'id',
  participationId: 'participationId',
  questionId: 'questionId',
  answerText: 'answerText',
  mediaUrl: 'mediaUrl',
  isCorrect: 'isCorrect',
  score: 'score',
  aiFeedback: 'aiFeedback',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SupplierScalarFieldEnum = {
  id: 'id',
  name: 'name',
  contact: 'contact',
  address: 'address',
  email: 'email',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TransactionScalarFieldEnum = {
  id: 'id',
  billId: 'billId',
  studentId: 'studentId',
  saleId: 'saleId',
  amount: 'amount',
  type: 'type',
  category: 'category',
  categoryId: 'categoryId',
  description: 'description',
  paymentMethod: 'paymentMethod',
  proofImage: 'proofImage',
  referenceNumber: 'referenceNumber',
  status: 'status',
  verifiedBy: 'verifiedBy',
  date: 'date',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TransactioncategoryScalarFieldEnum = {
  id: 'id',
  name: 'name',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.JabatanScalarFieldEnum = {
  id: 'id',
  name: 'name'
};

exports.Prisma.TeacherScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  name: 'name',
  nip: 'nip',
  nik: 'nik',
  gender: 'gender',
  pob: 'pob',
  dob: 'dob',
  religion: 'religion',
  nationality: 'nationality',
  phone: 'phone',
  address: 'address',
  maritalStatus: 'maritalStatus',
  jabatanId: 'jabatanId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  photo: 'photo'
};

exports.Prisma.Teacher_attendanceScalarFieldEnum = {
  id: 'id',
  teacherId: 'teacherId',
  date: 'date',
  checkIn: 'checkIn',
  checkOut: 'checkOut',
  status: 'status',
  locationLat: 'locationLat',
  locationLng: 'locationLng',
  photoUrl: 'photoUrl',
  documentUrl: 'documentUrl',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.Teacher_leave_requestScalarFieldEnum = {
  id: 'id',
  teacherId: 'teacherId',
  type: 'type',
  startDate: 'startDate',
  endDate: 'endDate',
  reason: 'reason',
  documentUrl: 'documentUrl',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.Teacher_lesson_attendanceScalarFieldEnum = {
  id: 'id',
  teacherId: 'teacherId',
  scheduleId: 'scheduleId',
  date: 'date',
  checkIn: 'checkIn',
  locationLat: 'locationLat',
  locationLng: 'locationLng',
  photoUrl: 'photoUrl',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  radius: 'radius'
};

exports.Prisma.UserScalarFieldEnum = {
  id: 'id',
  username: 'username',
  password: 'password',
  roleId: 'roleId',
  name: 'name',
  photo: 'photo',
  bio: 'bio',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  lastActive: 'lastActive',
  currentPath: 'currentPath',
  lastAction: 'lastAction',
  sessionToken: 'sessionToken',
  isActive: 'isActive',
  deviceId: 'deviceId',
  pushSubscription: 'pushSubscription'
};

exports.Prisma.User_followScalarFieldEnum = {
  followerId: 'followerId',
  followingId: 'followingId',
  createdAt: 'createdAt'
};

exports.Prisma.Student_followScalarFieldEnum = {
  followerId: 'followerId',
  followingId: 'followingId',
  createdAt: 'createdAt'
};

exports.Prisma.HolidayScalarFieldEnum = {
  id: 'id',
  name: 'name',
  startDate: 'startDate',
  endDate: 'endDate',
  description: 'description',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.Wa_messageScalarFieldEnum = {
  id: 'id',
  direction: 'direction',
  from: 'from',
  to: 'to',
  content: 'content',
  status: 'status',
  createdAt: 'createdAt'
};

exports.Prisma.Wa_templateScalarFieldEnum = {
  id: 'id',
  name: 'name',
  slug: 'slug',
  content: 'content',
  isActive: 'isActive',
  updatedAt: 'updatedAt'
};

exports.Prisma.ZiswafTransactionScalarFieldEnum = {
  id: 'id',
  studentId: 'studentId',
  amount: 'amount',
  category: 'category',
  status: 'status',
  validatedById: 'validatedById',
  proofUrl: 'proofUrl',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SortOrder = {
  asc: 'asc',
  desc: 'desc'
};

exports.Prisma.NullsOrder = {
  first: 'first',
  last: 'last'
};
exports.ZiswafCategory = exports.$Enums.ZiswafCategory = {
  ZAKAT: 'ZAKAT',
  INFAK: 'INFAK',
  SODAQAOH: 'SODAQAOH',
  WAKAF: 'WAKAF'
};

exports.ZiswafStatus = exports.$Enums.ZiswafStatus = {
  PENDING: 'PENDING',
  VALIDATED: 'VALIDATED',
  REJECTED: 'REJECTED'
};

exports.Prisma.ModelName = {
  Class: 'Class',
  academicyear: 'academicyear',
  attendance: 'attendance',
  bill: 'bill',
  bosfund: 'bosfund',
  feedefinition: 'feedefinition',
  lessonattendance: 'lessonattendance',
  major: 'major',
  permission: 'permission',
  product: 'product',
  purchasedetail: 'purchasedetail',
  purchasetransaction: 'purchasetransaction',
  role: 'role',
  rombel: 'rombel',
  sale: 'sale',
  saledetail: 'saledetail',
  schedule: 'schedule',
  schoollevel: 'schoollevel',
  schoolprofile: 'schoolprofile',
  semester: 'semester',
  student: 'student',
  pure_savings_transaction: 'pure_savings_transaction',
  student_activity: 'student_activity',
  student_activity_view: 'student_activity_view',
  student_activity_like: 'student_activity_like',
  student_activity_comment: 'student_activity_comment',
  studenthistory: 'studenthistory',
  subject: 'subject',
  exam_package: 'exam_package',
  question: 'question',
  exam_session: 'exam_session',
  exam_session_rombel: 'exam_session_rombel',
  exam_participation: 'exam_participation',
  student_answer: 'student_answer',
  supplier: 'supplier',
  transaction: 'transaction',
  transactioncategory: 'transactioncategory',
  jabatan: 'jabatan',
  teacher: 'teacher',
  teacher_attendance: 'teacher_attendance',
  teacher_leave_request: 'teacher_leave_request',
  teacher_lesson_attendance: 'teacher_lesson_attendance',
  user: 'user',
  user_follow: 'user_follow',
  student_follow: 'student_follow',
  holiday: 'holiday',
  wa_message: 'wa_message',
  wa_template: 'wa_template',
  ZiswafTransaction: 'ZiswafTransaction'
};

/**
 * This is a stub Prisma Client that will error at runtime if called.
 */
class PrismaClient {
  constructor() {
    return new Proxy(this, {
      get(target, prop) {
        let message
        const runtime = getRuntime()
        if (runtime.isEdge) {
          message = `PrismaClient is not configured to run in ${runtime.prettyName}. In order to run Prisma Client on edge runtime, either:
- Use Prisma Accelerate: https://pris.ly/d/accelerate
- Use Driver Adapters: https://pris.ly/d/driver-adapters
`;
        } else {
          message = 'PrismaClient is unable to run in this browser environment, or has been bundled for the browser (running in `' + runtime.prettyName + '`).'
        }
        
        message += `
If this is unexpected, please open an issue: https://pris.ly/prisma-prisma-bug-report`

        throw new Error(message)
      }
    })
  }
}

exports.PrismaClient = PrismaClient

Object.assign(exports, Prisma)
