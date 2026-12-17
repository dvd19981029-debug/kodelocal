'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  User,
  MapPin,
  ShieldCheck,
  Landmark,
  PhoneCall,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
} from 'lucide-react';

const DEPARTAMENTOS_SV = [
  'San Salvador',
  'La Libertad',
  'Santa Ana',
  'San Miguel',
  'Sonsonate',
  'Usulután',
  'Ahuachapán',
  'La Paz',
  'La Unión',
  'Cuscatlán',
  'Chalatenango',
  'Morazán',
  'San Vicente',
  'Cabañas',
];

const BANCOS_SV = [
  'Banco Agrícola',
  'Banco Cuscatlán',
  'BAC Credomatic',
  'Davivienda',
  'Banco Promerica',
  'Banco Hipotecario',
  'Banco Azul',
  'Fedecrédito',
  'Banco de Fomento Agropecuario',
  'Banco Industrial',
  'Atlántida',
  'ABANK',
  'Aún no tengo cuenta bancaria',
];

const AFP_OPTIONS = [
  'COF - AFP CONFÍA',
  'MAX - AFP CRECER',
  'ISP - INSTITUTO SALVADOREÑO DE PENSIONES',
  'ISS - UNIDAD DE PENSIONES DEL ISSS',
];

const DOC_TYPES = [
  '01 DUI',
  '02 PASAPORTE',
  '03 CARNÉ DE MINORIDAD',
  '04 CARNÉ DE RESIDENTE',
];

export default function RegistroColaboradorPage() {
  const params = useParams<{ token: string }>();
  const token = typeof params?.token === 'string' ? params.token : '';

  const [pageState, setPageState] = useState<'loading' | 'ready' | 'completed' | 'error'>('loading');
  const [companyName, setCompanyName] = useState('Grupo KÖDE / Aromaniak El Salvador');
  const [errorMessage, setErrorMessage] = useState('');
  const [completedName, setCompletedName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    secondName: '',
    firstLastName: '',
    secondLastName: '',
    marriedLastName: '',
    gender: 'MASCULINO',
    docType: '01 DUI',
    docNumber: '',
    phone: '',
    email: '',
    address: '',
    departmentGeo: 'San Salvador',
    municipioGeo: '',
    isssNumber: '',
    afpInstitution: 'COF - AFP CONFÍA',
    bankName: 'Banco Agrícola',
    bankAccountType: 'Ahorro',
    bankAccount: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
  });

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch(`/api/enrollment/${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.success) {
          setErrorMessage(data.error || 'Enlace inválido o expirado.');
          setPageState('error');
          return;
        }
        if (data.companyName) setCompanyName(data.companyName);
        if (data.status === 'COMPLETED') {
          setCompletedName(data.employeeName || '');
          setPageState('completed');
        } else {
          setPageState('ready');
        }
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage('No se pudo verificar el enlace. Intenta recargar la página.');
        setPageState('error');
      });
    return () => {
      active = false;
    };
  }, [token]);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const cleanDoc = form.docNumber.replace(/[\s-]/g, '');
    if (form.docType === '01 DUI' && !/^\d{9}$/.test(cleanDoc)) {
      setSubmitError('El DUI debe tener exactamente 9 dígitos (sin guion).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        docNumber: cleanDoc,
        bankName: form.bankName === 'Aún no tengo cuenta bancaria' ? '' : form.bankName,
        bankAccount: form.bankName === 'Aún no tengo cuenta bancaria' ? '' : form.bankAccount,
      };
      const res = await fetch(`/api/enrollment/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSubmitError(data.error || 'No se pudo completar el registro.');
        setSubmitting(false);
        return;
      }
      setCompletedName(data.employeeName || `${form.firstName} ${form.firstLastName}`);
      setPageState('completed');
    } catch {
      setSubmitError('Error de conexión. Verifica tu internet e intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        {/* Encabezado */}
        <div className="text-center mb-6">
          <img
            src="/images/logo.png"
            alt="Aromaniak"
            className="h-12 w-auto mx-auto mb-3 object-contain"
          />
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Ficha de Ingreso de Colaborador
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {companyName}
          </p>
        </div>

        {pageState === 'loading' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-xs">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-600">Verificando enlace de registro...</p>
          </div>
        )}

        {pageState === 'error' && (
          <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-xs">
            <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
            <h2 className="text-base font-bold text-slate-900">Enlace no disponible</h2>
            <p className="text-sm text-slate-600 mt-1">{errorMessage}</p>
          </div>
        )}

        {pageState === 'completed' && (
          <div className="bg-white rounded-2xl border border-emerald-200 p-8 text-center shadow-xs">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900">¡Registro completado!</h2>
            <p className="text-sm text-slate-600 mt-2">
              {completedName ? (
                <>
                  Gracias, <strong className="text-slate-900">{completedName}</strong>. Tus datos ya quedaron registrados en el sistema de RRHH y Planilla.
                </>
              ) : (
                'Tus datos fueron guardados correctamente en el sistema de RRHH y Planilla.'
              )}
            </p>
            <p className="text-xs text-slate-400 mt-4">
              Ya puedes cerrar esta ventana.
            </p>
          </div>
        )}

        {pageState === 'ready' && (
          <form onSubmit={handleSubmit} className="space-y-5">
            {submitError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* 1. Datos Personales */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <User className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  1. Datos Personales (según DUI)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Primer Nombre *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.firstName}
                    onChange={(e) => updateField('firstName', e.target.value)}
                    placeholder="Ej. Carlos"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Segundo Nombre
                  </label>
                  <input
                    type="text"
                    value={form.secondName}
                    onChange={(e) => updateField('secondName', e.target.value)}
                    placeholder="Ej. Eduardo"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Primer Apellido *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.firstLastName}
                    onChange={(e) => updateField('firstLastName', e.target.value)}
                    placeholder="Ej. Hernández"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Segundo Apellido
                  </label>
                  <input
                    type="text"
                    value={form.secondLastName}
                    onChange={(e) => updateField('secondLastName', e.target.value)}
                    placeholder="Ej. López"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Apellido de Casada (opcional)
                  </label>
                  <input
                    type="text"
                    value={form.marriedLastName}
                    onChange={(e) => updateField('marriedLastName', e.target.value)}
                    placeholder="Solo si aplica en DUI"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Género *
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="MASCULINO">Masculino</option>
                    <option value="FEMENINO">Femenino</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tipo de Documento *
                  </label>
                  <select
                    value={form.docType}
                    onChange={(e) => updateField('docType', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {DOC_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Número de Documento (sin guiones) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.docNumber}
                    onChange={(e) => updateField('docNumber', e.target.value)}
                    placeholder={form.docType === '01 DUI' ? 'Ej. 055935292' : 'Número de documento'}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </section>

            {/* 2. Contacto y Domicilio */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <MapPin className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  2. Contacto y Domicilio
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="Ej. 7890-1234"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Departamento *
                  </label>
                  <select
                    value={form.departmentGeo}
                    onChange={(e) => updateField('departmentGeo', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {DEPARTAMENTOS_SV.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Municipio / Distrito *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.municipioGeo}
                    onChange={(e) => updateField('municipioGeo', e.target.value)}
                    placeholder="Ej. Santa Tecla"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dirección exacta de residencia *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="Colonia, calle, número de casa / apartamento"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </section>

            {/* 3. Seguridad Social (ISSS y AFP) */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  3. Seguridad Social (ISSS y AFP)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Número de ISSS (opcional si aún no tiene)
                  </label>
                  <input
                    type="text"
                    value={form.isssNumber}
                    onChange={(e) => updateField('isssNumber', e.target.value)}
                    placeholder="Ej. 125972109"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Institución AFP *
                  </label>
                  <select
                    value={form.afpInstitution}
                    onChange={(e) => updateField('afpInstitution', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {AFP_OPTIONS.map((afp) => (
                      <option key={afp} value={afp}>
                        {afp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* 4. Datos Bancarios */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Landmark className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  4. Datos Bancarios (para pago de planilla)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Banco
                  </label>
                  <select
                    value={form.bankName}
                    onChange={(e) => updateField('bankName', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {BANCOS_SV.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                {form.bankName !== 'Aún no tengo cuenta bancaria' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tipo de Cuenta
                      </label>
                      <select
                        value={form.bankAccountType}
                        onChange={(e) => updateField('bankAccountType', e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Ahorro">Ahorro</option>
                        <option value="Corriente">Corriente</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Número de Cuenta
                      </label>
                      <input
                        type="text"
                        value={form.bankAccount}
                        onChange={(e) => updateField('bankAccount', e.target.value)}
                        placeholder="Sin guiones ni espacios"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* 5. Contacto de Emergencia */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <PhoneCall className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  5. Contacto de Emergencia
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre completo y parentesco
                  </label>
                  <input
                    type="text"
                    value={form.emergencyContactName}
                    onChange={(e) => updateField('emergencyContactName', e.target.value)}
                    placeholder="Ej. María López (Madre)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono de emergencia
                  </label>
                  <input
                    type="tel"
                    value={form.emergencyContactPhone}
                    onChange={(e) => updateField('emergencyContactPhone', e.target.value)}
                    placeholder="Ej. 7123-4567"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </section>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Enviando datos...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Enviar Ficha de Registro</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
