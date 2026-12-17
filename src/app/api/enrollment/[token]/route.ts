import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ENROLLMENT_CATEGORY = 'hr_enrollment';
const PLANILLA_CATEGORY = 'system_config';
const PLANILLA_TOPIC = 'payroll_planilla_sv_v1';

const TOKEN_REGEX = /^[a-zA-Z0-9_-]{12,64}$/;

interface EnrollmentRecordPayload {
  token: string;
  status: 'PENDING' | 'COMPLETED';
  companyName?: string;
  createdAt: string;
  expiresAt?: string;
  preset?: {
    position?: string;
    department?: string;
    baseSalaryMonthly?: number;
    contractType?: 'PLANILLA' | 'SERVICIOS_PROFESIONALES';
    jornadaId?: string;
    hireDate?: string;
  };
  completedAt?: string;
  employeeId?: string;
  employeeCode?: string;
  employeeName?: string;
  submittedData?: Record<string, any>;
}

function cleanStr(val: unknown, maxLen = 120): string {
  return String(val ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, maxLen);
}

function getTodaySvISO(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/El_Salvador',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token || !TOKEN_REGEX.test(token)) {
      return NextResponse.json(
        { success: false, error: 'Enlace de registro inválido.' },
        { status: 400 }
      );
    }

    const record = await prisma.mirandaBusinessMemory.findFirst({
      where: {
        category: ENROLLMENT_CATEGORY,
        topic: `enrollment_${token}`,
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (!record?.instruction) {
      return NextResponse.json(
        { success: false, error: 'Enlace de registro no encontrado o expirado.' },
        { status: 404 }
      );
    }

    let payload: EnrollmentRecordPayload;
    try {
      payload = JSON.parse(record.instruction);
    } catch {
      return NextResponse.json(
        { success: false, error: 'Registro de enlace corrupto.' },
        { status: 500 }
      );
    }

    if (payload.status === 'COMPLETED') {
      return NextResponse.json({
        success: true,
        status: 'COMPLETED',
        companyName: payload.companyName || 'Grupo KÖDE / Aromaniak El Salvador',
        completedAt: payload.completedAt || null,
        employeeName: payload.employeeName || null,
      });
    }

    if (payload.expiresAt && Date.now() > new Date(payload.expiresAt).getTime()) {
      return NextResponse.json(
        { success: false, status: 'EXPIRED', error: 'Este enlace de registro ha expirado. Solicita uno nuevo.' },
        { status: 410 }
      );
    }

    return NextResponse.json({
      success: true,
      status: 'PENDING',
      companyName: payload.companyName || 'Grupo KÖDE / Aromaniak El Salvador',
      expiresAt: payload.expiresAt || null,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error consultando el enlace.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token || !TOKEN_REGEX.test(token)) {
      return NextResponse.json(
        { success: false, error: 'Enlace de registro inválido.' },
        { status: 400 }
      );
    }

    const record = await prisma.mirandaBusinessMemory.findFirst({
      where: {
        category: ENROLLMENT_CATEGORY,
        topic: `enrollment_${token}`,
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (!record?.instruction) {
      return NextResponse.json(
        { success: false, error: 'Enlace de registro no encontrado.' },
        { status: 404 }
      );
    }

    const payload: EnrollmentRecordPayload = JSON.parse(record.instruction);

    if (payload.status === 'COMPLETED') {
      return NextResponse.json(
        { success: false, error: 'Este enlace ya fue utilizado para completar un registro.' },
        { status: 409 }
      );
    }

    if (payload.expiresAt && Date.now() > new Date(payload.expiresAt).getTime()) {
      return NextResponse.json(
        { success: false, error: 'Este enlace de registro ha expirado.' },
        { status: 410 }
      );
    }

    const body = await request.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: 'Datos inválidos.' }, { status: 400 });
    }

    const firstName = cleanStr(body.firstName, 40).toUpperCase();
    const secondName = cleanStr(body.secondName, 40).toUpperCase();
    const firstLastName = cleanStr(body.firstLastName, 40).toUpperCase();
    const secondLastName = cleanStr(body.secondLastName, 40).toUpperCase();
    const marriedLastName = cleanStr(body.marriedLastName, 40).toUpperCase();
    const gender: 'MASCULINO' | 'FEMENINO' =
      body.gender === 'FEMENINO' ? 'FEMENINO' : 'MASCULINO';

    const allowedDocTypes = [
      '01 DUI',
      '02 PASAPORTE',
      '03 CARNÉ DE MINORIDAD',
      '04 CARNÉ DE RESIDENTE',
    ];
    const docType = allowedDocTypes.includes(body.docType) ? body.docType : '01 DUI';
    const docNumber = cleanStr(body.docNumber, 30).replace(/[\s-]/g, '').toUpperCase();

    const phone = cleanStr(body.phone, 25);
    const email = cleanStr(body.email, 100).toLowerCase();
    const address = cleanStr(body.address, 220);
    const departmentGeo = cleanStr(body.departmentGeo, 50);
    const municipioGeo = cleanStr(body.municipioGeo, 80);

    const isssNumber = cleanStr(body.isssNumber, 25).replace(/[\s-]/g, '');
    const afpInstitution = cleanStr(body.afpInstitution, 80) || 'COF - AFP CONFÍA';

    const bankName = cleanStr(body.bankName, 60);
    const bankAccountType =
      body.bankAccountType === 'Corriente' ? 'Corriente' : 'Ahorro';
    const bankAccount = cleanStr(body.bankAccount, 40).replace(/[\s-]/g, '');

    const emergencyContactName = cleanStr(body.emergencyContactName, 80);
    const emergencyContactPhone = cleanStr(body.emergencyContactPhone, 25);

    if (!firstName || !firstLastName) {
      return NextResponse.json(
        { success: false, error: 'El primer nombre y primer apellido son obligatorios.' },
        { status: 400 }
      );
    }
    if (!docNumber || docNumber.length < 5) {
      return NextResponse.json(
        { success: false, error: 'Ingresa un número de documento válido.' },
        { status: 400 }
      );
    }
    if (docType === '01 DUI' && !/^\d{9}$/.test(docNumber)) {
      return NextResponse.json(
        { success: false, error: 'El DUI debe tener exactamente 9 dígitos (sin guion).' },
        { status: 400 }
      );
    }
    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'El número de teléfono es obligatorio.' },
        { status: 400 }
      );
    }
    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Ingresa un correo electrónico válido.' },
        { status: 400 }
      );
    }
    if (!address || !departmentGeo || !municipioGeo) {
      return NextResponse.json(
        { success: false, error: 'Completa dirección, departamento y municipio.' },
        { status: 400 }
      );
    }

    const fullNameParts = [
      firstName,
      secondName,
      firstLastName,
      secondLastName,
      marriedLastName,
    ].filter(Boolean);
    const fullName = toTitleCase(fullNameParts.join(' '));

    // Cargar planilla actual para registrar al nuevo colaborador directamente
    const planillaRecord = await prisma.mirandaBusinessMemory.findFirst({
      where: {
        category: PLANILLA_CATEGORY,
        topic: PLANILLA_TOPIC,
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (!planillaRecord?.instruction) {
      return NextResponse.json(
        { success: false, error: 'No se encontró la configuración de planilla activa.' },
        { status: 500 }
      );
    }

    const planillaData = JSON.parse(planillaRecord.instruction);
    const employees: any[] = Array.isArray(planillaData.employees) ? planillaData.employees : [];

    // Evitar duplicar por número de documento
    const alreadyExists = employees.some(
      (e) =>
        String(e.docNumber || '')
          .replace(/[\s-]/g, '')
          .toUpperCase() === docNumber
    );
    if (alreadyExists) {
      return NextResponse.json(
        {
          success: false,
          error: 'Ya existe un colaborador registrado con ese número de documento.',
        },
        { status: 409 }
      );
    }

    // Calcular siguiente ID y código correlativo
    let maxNum = employees.length;
    for (const e of employees) {
      const mId = String(e.id || '').match(/(\d+)$/);
      if (mId) maxNum = Math.max(maxNum, parseInt(mId[1], 10));
      const mCode = String(e.code || '').match(/(\d+)$/);
      if (mCode) maxNum = Math.max(maxNum, parseInt(mCode[1], 10));
    }
    const nextNum = maxNum + 1;
    const newEmpId = `emp-${nextNum}`;
    const newCode = String(nextNum).padStart(3, '0');

    const preset = payload.preset || {};
    const newEmployee: Record<string, any> = {
      id: newEmpId,
      code: newCode,
      firstName,
      secondName,
      firstLastName,
      secondLastName,
      marriedLastName,
      fullName,
      gender,
      hireDate: preset.hireDate || getTodaySvISO(),
      position: preset.position || 'Colaborador (Por asignar)',
      department: preset.department || 'OPERACIONES',
      jornadaId: preset.jornadaId || 'jor-ventas',
      docType,
      docNumber,
      isssNumber,
      afpInstitution,
      baseSalaryMonthly: typeof preset.baseSalaryMonthly === 'number' ? preset.baseSalaryMonthly : 0,
      hoursPerDay: 8,
      workplaceCenter: '1 - AROMANIAK EL SALVADOR',
      obsCode1: '00 - Sin Observación',
      obsCode2: '00 - Sin Observación',
      daysOverride: null,
      absenceDays: 0,
      subsidyDays: 0,
      subsidyAmount: 0,
      tardyMinutes: 0,
      otherIncome: 0,
      otherIncomeNote: '',
      otherIncomeTaxable: true,
      bonusItems: [],
      vacationAmount: 0,
      vacationDays: 0,
      otherDeductions: 0,
      contractType: preset.contractType || 'PLANILLA',
      phone,
      email,
      address,
      departmentGeo,
      municipioGeo,
      bankName,
      bankAccountType,
      bankAccount,
      emergencyContactName,
      emergencyContactPhone,
      enrolledViaLinkAt: new Date().toISOString(),
    };

    planillaData.employees = [...employees, newEmployee];

    await prisma.mirandaBusinessMemory.update({
      where: { id: planillaRecord.id },
      data: { instruction: JSON.stringify(planillaData) },
    });

    const updatedEnrollment: EnrollmentRecordPayload = {
      ...payload,
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      employeeId: newEmpId,
      employeeCode: newCode,
      employeeName: fullName,
      submittedData: newEmployee,
    };

    await prisma.mirandaBusinessMemory.update({
      where: { id: record.id },
      data: { instruction: JSON.stringify(updatedEnrollment) },
    });

    return NextResponse.json({
      success: true,
      employeeId: newEmpId,
      employeeCode: newCode,
      employeeName: fullName,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error guardando el registro.' },
      { status: 500 }
    );
  }
}
