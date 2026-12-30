import type React from 'react';
import { useState, useEffect, useRef } from 'react';
import {
  X,
  UserPlus,
  CheckCircle2,
  Check,
  ArrowRight,
  ArrowLeft,
  Upload,
  AlertCircle,
  Lock,
  Eye,
  EyeOff,
  Building2,
  Camera,
  Calendar,
} from 'lucide-react';
import type { Member, MembershipCategoryItem } from '../types/members.types';
import { membersStore } from '../store/membersStore';
import { membersService } from '../services/membersService';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { INDIAN_STATES, STATE_CITIES } from '@/features/membership/data/membershipCategoriesData';
import { CalendarDatePicker } from '@/components/common/CalendarDatePicker';
import { calculateAge } from '@/utils/age';

interface AddMemberModalProps {
  visible: boolean;
  onClose: () => void;
  categories: MembershipCategoryItem[];
  onCreated?: (createdMember?: Member) => void;
}

interface UploadedDoc {
  name: string;
  size: string;
  type: string;
  dataUri: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ValidityPreset = '1Y' | '2Y' | '5Y' | '10Y' | 'LIFETIME' | 'CUSTOM';

const VALIDITY_PRESETS: { id: Exclude<ValidityPreset, 'CUSTOM'>; label: string; years: number }[] = [
  { id: '1Y', label: '1 Year', years: 1 },
  { id: '2Y', label: '2 Years', years: 2 },
  { id: '5Y', label: '5 Years', years: 5 },
  { id: '10Y', label: '10 Years', years: 10 },
  { id: 'LIFETIME', label: 'Lifetime', years: 100 },
];

function getLocalTodayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function addYearsToIso(startIso: string, years: number): string {
  if (!startIso || !Number.isFinite(years) || years < 0) return '';
  const [y, m, day] = startIso.split('-').map(Number);
  if (!y || !m || !day) return '';
  const targetYear = y + Math.trunc(years);
  const maxDay = new Date(targetYear, m, 0).getDate();
  const clampedDay = Math.min(day, maxDay);
  return `${targetYear}-${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function getMembershipValidityPreview(
  startIso: string,
  expiryIso: string,
  todayIso: string
): { tone: 'emerald' | 'amber' | 'rose'; text: string; isExpired: boolean } | null {
  if (!startIso || !expiryIso) return null;
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${expiryIso}T00:00:00`);
  const today = new Date(`${todayIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  if (end < start) {
    return { tone: 'rose', text: 'Valid Till cannot be earlier than Member Since date', isExpired: false };
  }
  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  const remainingDays = Math.round((end.getTime() - today.getTime()) / 86400000);
  if (remainingDays < 0) {
    return {
      tone: 'rose',
      text: `Expired ${Math.abs(remainingDays)} day${Math.abs(remainingDays) === 1 ? '' : 's'} ago • Will save as Inactive`,
      isExpired: true,
    };
  }
  if (remainingDays <= 30) {
    return {
      tone: 'amber',
      text: `Expiring Soon (${remainingDays} day${remainingDays === 1 ? '' : 's'} remaining) • Active`,
      isExpired: false,
    };
  }
  const yearsApprox = Math.round((totalDays / 365) * 10) / 10;
  return {
    tone: 'emerald',
    text: `Active • ${totalDays >= 36500 ? 'Lifetime' : `${yearsApprox} yr${yearsApprox === 1 ? '' : 's'} tenure`} (${remainingDays} days remaining)`,
    isExpired: false,
  };
}

export const AddMemberModal: React.FC<AddMemberModalProps> = (props) => {
  if (!props.visible) return null;
  return <AddMemberModalContent {...props} />;
};

const AddMemberModalContent: React.FC<AddMemberModalProps> = ({
  visible,
  onClose,
  categories,
  onCreated,
}) => {
  const modalBodyRef = useRef<HTMLDivElement>(null);
  const propCategoryId = categories[0]?.id;
  const [resolvedCategoryId, setResolvedCategoryId] = useState<string | undefined>(
    propCategoryId && UUID_REGEX.test(propCategoryId) ? propCategoryId : undefined
  );
  const [todayIso] = useState(() => getLocalTodayIso());

  // Stepper Phase: 1 = Personal, 2 = Address, 3 = Organization & Confirm
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Step 1: Personal Information
  const [membershipId, setMembershipId] = useState('');
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [startDate, setStartDate] = useState(todayIso);
  const [validityPreset, setValidityPreset] = useState<ValidityPreset>('1Y');
  const [customYears, setCustomYears] = useState<string>('1');
  const [expiryDate, setExpiryDate] = useState(() => addYearsToIso(todayIso, 1));
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [email, setEmail] = useState('');
  const [qualification, setQualification] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [photoDoc, setPhotoDoc] = useState<UploadedDoc | null>(null);

  // Step 2: Address Information
  const [address, setAddress] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [pincode, setPincode] = useState('');
  const [country, setCountry] = useState('India');
  const [policeStation, setPoliceStation] = useState('');

  // Step 3: Organization Information & Optional Documents
  const [stateCouncil, setStateCouncil] = useState('Maharashtra State Council');
  const [districtCouncil, setDistrictCouncil] = useState('');
  const [designation, setDesignation] = useState('');
  const [positions, setPositions] = useState<{ id: number; name: string; note?: string }[]>([]);
  const [identityProofDoc, setIdentityProofDoc] = useState<UploadedDoc | null>(null);
  const [addressProofDoc, setAddressProofDoc] = useState<UploadedDoc | null>(null);
  const [qualificationDoc, setQualificationDoc] = useState<UploadedDoc | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [agreedConstitution, setAgreedConstitution] = useState(true);
  const [agreedVerification, setAgreedVerification] = useState(true);

  // Validation & UI State
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useLockBodyScroll(visible);

  useEffect(() => {
    let active = true;
    if (!propCategoryId || !UUID_REGEX.test(propCategoryId)) {
      membersService.getCategories().then((cats) => {
        if (active && Array.isArray(cats)) {
          const valid = cats.find((c) => UUID_REGEX.test(c.id));
          if (valid) setResolvedCategoryId(valid.id);
        }
      });
    }

    membersService.getPositions().then((list) => {
      if (active && list.length > 0) {
        setPositions(list);
      }
    });
    return () => {
      active = false;
    };
  }, [propCategoryId]);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (doc: UploadedDoc | null) => void,
    fieldKey: string,
    imageOnly = false
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = imageOnly ? 2 * 1024 * 1024 : 5 * 1024 * 1024;
    if (imageOnly && !['image/jpeg', 'image/jpg', 'image/png'].includes(file.type.toLowerCase())) {
      setErrors((prev) => ({ ...prev, [fieldKey]: 'Profile photograph must be JPG, JPEG, or PNG.' }));
      return;
    }
    if (file.size > maxBytes) {
      setErrors((prev) => ({
        ...prev,
        [fieldKey]: `File exceeds maximum size of ${imageOnly ? '2 MB' : '5 MB'}.`,
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUri = typeof reader.result === 'string' ? reader.result : '';
      setter({
        name: file.name,
        size: file.size < 1024 * 1024
          ? `${Math.max(1, Math.round(file.size / 1024))} KB`
          : `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        type: file.type || 'application/octet-stream',
        dataUri,
      });
      setErrors((prev) => ({ ...prev, [fieldKey]: '' }));
    };
    reader.readAsDataURL(file);
  };

  const validateStep1 = (): boolean => {
    const errs: Record<string, string> = {};
    const cleanMemberId = membershipId.trim().toUpperCase();
    if (cleanMemberId) {
      if (cleanMemberId.length < 3) {
        errs.membershipId = 'Member ID must be at least 3 characters';
      } else {
        const dupLocal = membersStore
          .getAllMembers()
          .some((m) => (m.membershipId || '').trim().toUpperCase() === cleanMemberId);
        if (dupLocal) {
          errs.membershipId = `Member ID "${cleanMemberId}" is already assigned to another member.`;
        }
      }
    }

    if (!fullName.trim()) {
      errs.fullName = 'Full Name is required';
    } else if (fullName.trim().length < 3) {
      errs.fullName = 'Full Name must be at least 3 characters';
    }

    if (!dob) {
      errs.dob = 'Date of Birth is required';
    } else {
      const age = calculateAge(dob);
      if (age === null || age < 18) {
        errs.dob = 'Member must be at least 18 years old';
      }
    }

    if (!startDate) {
      errs.startDate = 'Member Since date is required';
    }
    if (!expiryDate) {
      errs.expiryDate = 'Valid Till date is required';
    } else if (startDate && expiryDate < startDate) {
      errs.expiryDate = 'Valid Till date cannot be earlier than Member Since date';
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone) {
      errs.phone = 'Mobile Number is required';
    } else if (cleanPhone.length !== 10) {
      errs.phone = 'Mobile number must be exactly 10 digits';
    }

    const cleanAlt = alternatePhone.replace(/\D/g, '');
    if (alternatePhone.trim() && cleanAlt.length !== 10) {
      errs.alternatePhone = 'Alternate mobile number must be 10 digits';
    } else if (cleanAlt && cleanAlt === cleanPhone) {
      errs.alternatePhone = 'Alternate mobile must differ from primary mobile number';
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address';
    }

    if (password.trim() && password.trim().length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = (): boolean => {
    const errs: Record<string, string> = {};
    if (!address.trim()) {
      errs.address = 'Address is required';
    }
    if (!state.trim()) {
      errs.state = 'State is required';
    }
    if (!city.trim()) {
      errs.city = 'City is required';
    }
    if (!district.trim()) {
      errs.district = 'District is required';
    }
    if (!pincode.trim()) {
      errs.pincode = 'PIN Code is required';
    } else if (!/^\d{6}$/.test(pincode.trim())) {
      errs.pincode = 'PIN Code must be exactly 6 digits';
    }
    if (!country.trim()) {
      errs.country = 'Country is required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const scrollBodyTop = () => {
    modalBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setServerError('');
    if (currentStep === 1 && validateStep1()) {
      const cleanId = membershipId.trim().toUpperCase();
      if (cleanId) {
        try {
          const dup = await membersService.checkDuplicate({ membership_number: cleanId });
          if (dup?.isDuplicate && dup.field === 'membership_number') {
            setErrors((prev) => ({
              ...prev,
              membershipId: dup.message || `Member ID "${cleanId}" already exists.`,
            }));
            return;
          }
        } catch {
          // Backend also validates uniqueness on submit
        }
      }
      setCurrentStep(2);
      scrollBodyTop();
    } else if (currentStep === 2 && validateStep2()) {
      if (!stateCouncil.trim() && state.trim()) {
        setStateCouncil(`${state.trim()} State Council`);
      }
      if (!districtCouncil.trim() && (district.trim() || city.trim())) {
        setDistrictCouncil(`${(district || city).trim()} District Council`);
      }
      setCurrentStep(3);
      scrollBodyTop();
    }
  };

  const handleBack = () => {
    setErrors({});
    setServerError('');
    if (currentStep === 3) setCurrentStep(2);
    else if (currentStep === 2) setCurrentStep(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep !== 3) {
      await handleNext();
      return;
    }

    if (!validateStep1()) {
      setCurrentStep(1);
      setServerError('Please review required Personal Information fields.');
      return;
    }
    if (!validateStep2()) {
      setCurrentStep(2);
      setServerError('Please review required Address Information fields.');
      return;
    }
    if (!agreedConstitution || !agreedVerification) {
      setServerError('Please accept the mandatory declarations to save this member.');
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      try {
        const dup = await membersService.checkDuplicate({
          membership_number: membershipId.trim().toUpperCase() || undefined,
          phone: phone.trim(),
          email: email.trim() || undefined,
        });
        if (dup?.isDuplicate) {
          if (dup.field === 'membership_number') {
            setCurrentStep(1);
            setErrors((prev) => ({
              ...prev,
              membershipId: dup.message || 'This Member ID already exists.',
            }));
          } else {
            setServerError(dup.message || 'A member with this mobile number or email already exists.');
          }
          setIsSubmitting(false);
          return;
        }
      } catch {
        // Server also enforces duplicate protection on POST /memberships
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const uploadedDocsList: {
        id: string;
        name: string;
        title: string;
        fileName: string;
        type: string;
        fileSize: string;
        uploadedAt: string;
        uri?: string;
      }[] = [];

      if (photoDoc) {
        uploadedDocsList.push({
          id: `doc-${Date.now()}-photo`,
          name: 'Passport Size Photograph',
          title: 'Passport Size Photograph',
          fileName: photoDoc.name,
          type: 'PHOTOGRAPH',
          fileSize: photoDoc.size,
          uploadedAt: todayStr,
          uri: photoDoc.dataUri,
        });
      }
      if (identityProofDoc) {
        uploadedDocsList.push({
          id: `doc-${Date.now()}-id`,
          name: 'Identity Proof',
          title: 'Identity Proof',
          fileName: identityProofDoc.name,
          type: 'AADHAAR_CARD',
          fileSize: identityProofDoc.size,
          uploadedAt: todayStr,
          uri: identityProofDoc.dataUri,
        });
      }
      if (addressProofDoc) {
        uploadedDocsList.push({
          id: `doc-${Date.now()}-addr`,
          name: 'Address Proof',
          title: 'Address Proof',
          fileName: addressProofDoc.name,
          type: 'ADDRESS_PROOF',
          fileSize: addressProofDoc.size,
          uploadedAt: todayStr,
          uri: addressProofDoc.dataUri,
        });
      }
      if (qualificationDoc) {
        uploadedDocsList.push({
          id: `doc-${Date.now()}-qual`,
          name: 'Qualification Proof',
          title: 'Qualification Certificate',
          fileName: qualificationDoc.name,
          type: 'QUALIFICATION',
          fileSize: qualificationDoc.size,
          uploadedAt: todayStr,
          uri: qualificationDoc.dataUri,
        });
      }

      const isCurrentlyActive = expiryDate >= todayIso;
      const startIso = startDate ? new Date(`${startDate}T00:00:00.000Z`).toISOString() : undefined;
      const expiryIso = expiryDate ? new Date(`${expiryDate}T23:59:59.000Z`).toISOString() : undefined;

      const createdMember = await membersStore.createMember({
        ...(resolvedCategoryId ? { category_id: resolvedCategoryId } : {}),
        full_name: fullName.trim(),
        mobile_number: phone.trim(),
        email: email.trim() || undefined,
        password: password.trim() || undefined,
        avatar: photoDoc?.dataUri || undefined,
        membership_number: membershipId.trim().toUpperCase() || undefined,
        status: isCurrentlyActive ? 'ACTIVE' : 'EXPIRED',
        start_date: startIso,
        expiry_date: expiryIso,
        membership_type:
          validityPreset === 'CUSTOM'
            ? 'Custom Tenure'
            : VALIDITY_PRESETS.find((p) => p.id === validityPreset)?.label || 'Annual (1 Year)',
        membership_position: designation.trim() || undefined,
        payment_status: 'EXEMPT',
        payment_amount: 0,
        personal_details: {
          dob,
          gender,
          qualification: qualification.trim() || undefined,
          father_name: fatherName.trim() || undefined,
          alternate_mobile: alternatePhone.trim() || undefined,
          address: address.trim(),
          city: city.trim(),
          district: district.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          country: country.trim() || 'India',
          state_council: stateCouncil.trim() || undefined,
          district_council: districtCouncil.trim() || undefined,
          designation: designation.trim() || undefined,
        },
        application_data: {
          state_council: stateCouncil.trim() || undefined,
          district_council: districtCouncil.trim() || undefined,
          designation: designation.trim() || undefined,
          country: country.trim() || 'India',
          district: district.trim(),
          alternate_mobile: alternatePhone.trim() || undefined,
        },
        documents: uploadedDocsList,
        admin_notes: adminNotes.trim() || 'Added directly via Admin Portal',
        auto_activate: isCurrentlyActive,
      });

      onCreated?.(createdMember);
      onClose();
    } catch (err: any) {
      setServerError(err?.message || 'Failed to save member. Please verify details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const citiesForState = STATE_CITIES[state] || [];
  const stepMeta: { num: 1 | 2 | 3; label: string }[] = [
    { num: 1, label: 'Personal' },
    { num: 2, label: 'Address' },
    { num: 3, label: 'Organization' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#011F39]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-[#DCE4EC] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Banner */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-[#062744] text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FAD465]/15 border border-[#FAD465]/30 flex items-center justify-center text-[#FAD465]">
              <UserPlus size={16} />
            </div>
            <div>
              <h3 className="text-base font-bold font-['Playfair_Display',Georgia,serif] text-white leading-tight">
                Add New Member
              </h3>
              <p className="text-[11px] text-[#DBE5EE]">HRSJM Admin Portal — Direct Member Registration</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
            aria-label="Close Add Member modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* 3-Step Stepper Progress Bar */}
        <div className="bg-[#FAF7F0] border-b border-[#DCE4EC] px-4 sm:px-6 py-3 shrink-0">
          <div className="flex items-center justify-between max-w-md mx-auto">
            {stepMeta.map((step, idx) => (
              <div key={step.num} className="flex items-center flex-1 last:flex-none">
                <button
                  type="button"
                  onClick={() => {
                    if (step.num < currentStep) {
                      setCurrentStep(step.num);
                      scrollBodyTop();
                    }
                  }}
                  className="flex flex-col items-center z-10 cursor-pointer group focus:outline-none"
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow-xs ${
                      currentStep > step.num
                        ? 'bg-[#E9B82E] text-[#062744]'
                        : currentStep === step.num
                          ? 'bg-[#062744] text-[#FAD465] border-2 border-[#E9B82E]'
                          : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {currentStep > step.num ? <Check size={14} /> : step.num}
                  </div>
                  <span className="text-[10px] font-bold text-[#011F39] mt-1 whitespace-nowrap">
                    {step.label}
                  </span>
                </button>
                {idx < stepMeta.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 -mt-4 transition-colors ${
                      currentStep > step.num ? 'bg-[#E9B82E]' : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div ref={modalBodyRef} className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
            {serverError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle size={15} className="text-red-600 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            {/* STEP 1: Personal Information */}
            {currentStep === 1 && (
              <div className="space-y-4 pb-12">
                <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[#011F39]">Personal Information</h4>
                    <p className="text-[11px] text-[#718096]">
                      Fields marked with <span className="text-rose-500 font-bold">*</span> are mandatory.
                    </p>
                  </div>
                </div>

                {/* Profile Photograph Upload */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 rounded-xl border border-[#DCE4EC] bg-[#FAF7F0]/50">
                  <div className="w-16 h-16 rounded-full bg-[#062744] border-2 border-[#FAD465] overflow-hidden flex items-center justify-center shrink-0 text-[#FAD465]">
                    {photoDoc?.dataUri ? (
                      <img src={photoDoc.dataUri} alt="Member preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera size={22} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-[#011F39]">Profile Photograph</div>
                    <p className="text-[11px] text-[#718096] mt-0.5">
                      JPG or PNG up to 2 MB. Used on the official HRSJM Member ID Card.
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#062744]/30 bg-white hover:bg-slate-50 text-xs font-semibold text-[#062744] cursor-pointer transition">
                        <Upload size={13} />
                        <span>{photoDoc ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setPhotoDoc, 'photoDoc', true)}
                        />
                      </label>
                      {photoDoc && (
                        <button
                          type="button"
                          onClick={() => setPhotoDoc(null)}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove ({photoDoc.name})
                        </button>
                      )}
                    </div>
                    {errors.photoDoc && <p className="text-[11px] text-red-600 mt-1">{errors.photoDoc}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Member ID <span className="text-[11px] font-normal text-slate-500">(optional — leave blank to auto-generate)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. HRSJM-00004"
                      value={membershipId}
                      onChange={(e) => {
                        setMembershipId(e.target.value.toUpperCase());
                        if (errors.membershipId) setErrors((prev) => ({ ...prev, membershipId: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm font-mono font-semibold rounded-xl border bg-white transition focus:outline-none ${
                        errors.membershipId ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    />
                    {errors.membershipId && <p className="text-[11px] text-red-600 mt-1">{errors.membershipId}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ramesh Kumar Sharma"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                        errors.fullName ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    />
                    {errors.fullName && <p className="text-[11px] text-red-600 mt-1">{errors.fullName}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Father&apos;s / Husband&apos;s Name
                    </label>
                    <input
                      type="text"
                      placeholder="Father's / Husband's full name"
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                    />
                  </div>

                  <div>
                    <CalendarDatePicker
                      label="Date of Birth"
                      required
                      minAge={18}
                      value={dob}
                      onChange={(val) => {
                        setDob(val);
                        if (errors.dob) setErrors((prev) => ({ ...prev, dob: '' }));
                      }}
                      placeholder="dd-mm-yyyy"
                      maxDate={todayIso}
                      error={errors.dob}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Gender <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Dynamic Membership Tenure (Member Since & Valid Till) */}
                  <div className="sm:col-span-2 p-3.5 rounded-xl border border-[#DCE4EC] bg-[#FAF7F0]/60 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#011F39] flex items-center gap-1.5">
                          <Calendar size={14} className="text-[#062744]" />
                          <span>Membership Tenure <span className="text-rose-500">*</span></span>
                        </div>
                        <p className="text-[11px] text-[#718096]">
                          Set from when the member joined and till when membership remains valid.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {VALIDITY_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setValidityPreset(preset.id);
                              setCustomYears(String(preset.years));
                              const base = startDate || todayIso;
                              if (!startDate) setStartDate(base);
                              setExpiryDate(addYearsToIso(base, preset.years));
                              setErrors((prev) => ({ ...prev, startDate: '', expiryDate: '' }));
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                              validityPreset === preset.id
                                ? 'bg-[#062744] text-[#FAD465] border-[#062744]'
                                : 'bg-white text-[#34516D] border-[#DCE4EC] hover:border-[#062744]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                        <div className="flex items-center gap-1 bg-white border border-[#DCE4EC] rounded-lg px-2 py-0.5 focus-within:border-[#062744]">
                          <input
                            type="number"
                            min={1}
                            max={100}
                            aria-label="Custom duration in years"
                            placeholder="Yrs"
                            value={customYears}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setCustomYears(raw);
                              const yrs = parseInt(raw, 10);
                              if (!Number.isNaN(yrs) && yrs >= 1 && yrs <= 100) {
                                const matchingPreset = VALIDITY_PRESETS.find((p) => p.years === yrs);
                                setValidityPreset(matchingPreset ? matchingPreset.id : 'CUSTOM');
                                const base = startDate || todayIso;
                                if (!startDate) setStartDate(base);
                                setExpiryDate(addYearsToIso(base, yrs));
                                setErrors((prev) => ({ ...prev, startDate: '', expiryDate: '' }));
                              } else {
                                setValidityPreset('CUSTOM');
                              }
                            }}
                            className="w-11 text-[11px] font-bold text-[#011F39] bg-transparent focus:outline-none text-center"
                          />
                          <span className="text-[10px] font-semibold text-slate-500">Yrs</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <CalendarDatePicker
                          label="Member Since (From)"
                          required
                          minDate="1950-01-01"
                          maxDate="2100-12-31"
                          value={startDate}
                          onChange={(val) => {
                            setStartDate(val);
                            const yrs = parseInt(customYears, 10);
                            if (val && !Number.isNaN(yrs) && yrs >= 1 && yrs <= 100 && validityPreset !== 'CUSTOM') {
                              setExpiryDate(addYearsToIso(val, yrs));
                            } else if (val && !Number.isNaN(yrs) && yrs >= 1 && yrs <= 100 && customYears.trim() !== '') {
                              setExpiryDate(addYearsToIso(val, yrs));
                            }
                            if (errors.startDate || errors.expiryDate) {
                              setErrors((prev) => ({ ...prev, startDate: '', expiryDate: '' }));
                            }
                          }}
                          placeholder="dd-mm-yyyy"
                          error={errors.startDate}
                        />
                      </div>

                      <div>
                        <CalendarDatePicker
                          label="Valid Till (Expiry Date)"
                          required
                          minDate={startDate || '1950-01-01'}
                          maxDate="2135-12-31"
                          value={expiryDate}
                          onChange={(val) => {
                            setExpiryDate(val);
                            setValidityPreset('CUSTOM');
                            setCustomYears('');
                            if (errors.expiryDate) setErrors((prev) => ({ ...prev, expiryDate: '' }));
                          }}
                          placeholder="dd-mm-yyyy"
                          error={errors.expiryDate}
                        />
                      </div>
                    </div>

                    {(() => {
                      const preview = getMembershipValidityPreview(startDate, expiryDate, todayIso);
                      if (!preview) return null;
                      const badgeCls =
                        preview.tone === 'rose'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : preview.tone === 'amber'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                      return (
                        <div className={`text-[11px] font-semibold px-3 py-1.5 rounded-lg border ${badgeCls}`}>
                          {preview.text}
                        </div>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Mobile Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      placeholder="10-digit mobile number"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                        errors.phone ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    />
                    {errors.phone && <p className="text-[11px] text-red-600 mt-1">{errors.phone}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Alternate Mobile Number
                    </label>
                    <input
                      type="tel"
                      placeholder="Optional 10-digit number"
                      maxLength={10}
                      value={alternatePhone}
                      onChange={(e) => {
                        setAlternatePhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                        if (errors.alternatePhone) setErrors((prev) => ({ ...prev, alternatePhone: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                        errors.alternatePhone ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    />
                    {errors.alternatePhone && <p className="text-[11px] text-red-600 mt-1">{errors.alternatePhone}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">Email Address</label>
                    <input
                      type="email"
                      placeholder="member@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                        errors.email ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    />
                    {errors.email && <p className="text-[11px] text-red-600 mt-1">{errors.email}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">Educational Qualification</label>
                    <input
                      type="text"
                      placeholder="e.g. Graduate, Advocate, 12th Pass"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Portal Login Password (Optional)
                    </label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min 6 characters (leave blank for default portal setup)"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                        }}
                        className={`w-full pl-9 pr-10 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                          errors.password ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#06294D] cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {errors.password && <p className="text-[11px] text-red-600 mt-1">{errors.password}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Address Information */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-sm font-bold text-[#011F39]">Address Information</h4>
                  <p className="text-[11px] text-[#718096]">
                    Residential address used for ID card records and welcome kit dispatch.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#34516D] mb-1">
                    Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="House No., Street, Landmark"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (errors.address) setErrors((prev) => ({ ...prev, address: '' }));
                    }}
                    className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                      errors.address ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                    }`}
                  />
                  {errors.address && <p className="text-[11px] text-red-600 mt-1">{errors.address}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      State <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={state}
                      onChange={(e) => {
                        const nextState = e.target.value;
                        setState(nextState);
                        setCity('');
                        setStateCouncil(`${nextState} State Council`);
                        if (errors.state) setErrors((prev) => ({ ...prev, state: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white focus:outline-none transition ${
                        errors.state ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    >
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    {errors.state && <p className="text-[11px] text-red-600 mt-1">{errors.state}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      City <span className="text-rose-500">*</span>
                    </label>
                    {citiesForState.length > 0 ? (
                      <select
                        value={city}
                        onChange={(e) => {
                          const nextCity = e.target.value;
                          setCity(nextCity);
                          if (!district.trim()) setDistrict(nextCity);
                          if (errors.city) setErrors((prev) => ({ ...prev, city: '' }));
                        }}
                        className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                          errors.city ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                        }`}
                      >
                        <option value="">Select City</option>
                        {citiesForState.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Enter City"
                        value={city}
                        onChange={(e) => {
                          setCity(e.target.value);
                          if (errors.city) setErrors((prev) => ({ ...prev, city: '' }));
                        }}
                        className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                          errors.city ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                        }`}
                      />
                    )}
                    {errors.city && <p className="text-[11px] text-red-600 mt-1">{errors.city}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      District <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Mumbai Suburban"
                      value={district}
                      onChange={(e) => {
                        setDistrict(e.target.value);
                        if (errors.district) setErrors((prev) => ({ ...prev, district: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                        errors.district ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    />
                    {errors.district && <p className="text-[11px] text-red-600 mt-1">{errors.district}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      PIN Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="6-digit PIN"
                      value={pincode}
                      onChange={(e) => {
                        setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                        if (errors.pincode) setErrors((prev) => ({ ...prev, pincode: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                        errors.pincode ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    />
                    {errors.pincode && <p className="text-[11px] text-red-600 mt-1">{errors.pincode}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Country <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="India"
                      value={country}
                      onChange={(e) => {
                        setCountry(e.target.value);
                        if (errors.country) setErrors((prev) => ({ ...prev, country: '' }));
                      }}
                      className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-white transition focus:outline-none ${
                        errors.country ? 'border-red-400 bg-red-50/20' : 'border-[#DCE4EC] focus:border-[#06294D]'
                      }`}
                    />
                    {errors.country && <p className="text-[11px] text-red-600 mt-1">{errors.country}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Local Police Station (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Civil Lines Police Station"
                      value={policeStation}
                      onChange={(e) => setPoliceStation(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Organization Information & Final Confirmation */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-sm font-bold text-[#011F39] flex items-center gap-1.5">
                    <Building2 size={15} className="text-[#062744]" />
                    <span>Organization Information &amp; Confirmation</span>
                  </h4>
                  <p className="text-[11px] text-[#718096]">
                    Specify council assignment, optional designation, and save directly into Members.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">State Council</label>
                    <input
                      type="text"
                      placeholder={`e.g. ${state || 'Maharashtra'} State Council`}
                      value={stateCouncil}
                      onChange={(e) => setStateCouncil(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#34516D] mb-1">District / Local Council</label>
                    <input
                      type="text"
                      placeholder={`e.g. ${district || city || 'Mumbai'} District Council`}
                      value={districtCouncil}
                      onChange={(e) => setDistrictCouncil(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#34516D] mb-1">
                      Designation (if applicable)
                    </label>
                    {positions.length > 0 ? (
                      <select
                        value={designation}
                        onChange={(e) => setDesignation(e.target.value)}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                      >
                        <option value="">General Member / Not Applicable</option>
                        {positions.map((pos) => (
                          <option key={pos.id} value={pos.name}>
                            {pos.name}{pos.note ? ` (${pos.note})` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="e.g. District Coordinator, Legal Advisor"
                        value={designation}
                        onChange={(e) => setDesignation(e.target.value)}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                      />
                    )}
                  </div>
                </div>

                {/* Optional Supporting KYC Documents */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="p-2.5 rounded-xl border border-[#DCE4EC] bg-[#FAF7F0]/40">
                    <div className="text-[11px] font-bold text-[#011F39] mb-1">Identity Proof (Optional)</div>
                    {identityProofDoc ? (
                      <div className="flex items-center justify-between text-[11px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                        <span className="truncate">{identityProofDoc.name}</span>
                        <button type="button" onClick={() => setIdentityProofDoc(null)} className="text-rose-600 ml-1 cursor-pointer">
                          ×
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-1 p-1.5 border border-dashed border-[#DCE4EC] rounded-lg text-[11px] text-slate-600 bg-white cursor-pointer hover:border-[#06294D]">
                        <Upload size={12} />
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setIdentityProofDoc, 'identityProofDoc')}
                        />
                      </label>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl border border-[#DCE4EC] bg-[#FAF7F0]/40">
                    <div className="text-[11px] font-bold text-[#011F39] mb-1">Address Proof (Optional)</div>
                    {addressProofDoc ? (
                      <div className="flex items-center justify-between text-[11px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                        <span className="truncate">{addressProofDoc.name}</span>
                        <button type="button" onClick={() => setAddressProofDoc(null)} className="text-rose-600 ml-1 cursor-pointer">
                          ×
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-1 p-1.5 border border-dashed border-[#DCE4EC] rounded-lg text-[11px] text-slate-600 bg-white cursor-pointer hover:border-[#06294D]">
                        <Upload size={12} />
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setAddressProofDoc, 'addressProofDoc')}
                        />
                      </label>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl border border-[#DCE4EC] bg-[#FAF7F0]/40">
                    <div className="text-[11px] font-bold text-[#011F39] mb-1">Qualification (Optional)</div>
                    {qualificationDoc ? (
                      <div className="flex items-center justify-between text-[11px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                        <span className="truncate">{qualificationDoc.name}</span>
                        <button type="button" onClick={() => setQualificationDoc(null)} className="text-rose-600 ml-1 cursor-pointer">
                          ×
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-1 p-1.5 border border-dashed border-[#DCE4EC] rounded-lg text-[11px] text-slate-600 bg-white cursor-pointer hover:border-[#06294D]">
                        <Upload size={12} />
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setQualificationDoc, 'qualificationDoc')}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Review Summary & Admin Notes */}
                <div className="p-3.5 rounded-xl border border-[#DCE4EC] bg-[#FAF7F0]/70 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    <div>
                      <span className="text-slate-500">Member:</span>{' '}
                      <strong className="text-[#011F39]">{fullName}</strong> ({phone})
                    </div>
                    <div>
                      <span className="text-slate-500">Member ID:</span>{' '}
                      <strong className="font-mono text-[#011F39]">{membershipId.trim() || 'Auto-generated'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Location:</span>{' '}
                      <strong className="text-[#011F39]">{city}, {state}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Status:</span>{' '}
                      <strong className={expiryDate < todayIso ? 'text-rose-600' : 'text-emerald-700'}>
                        {expiryDate < todayIso ? 'Inactive (Expired)' : 'Active (Direct Enrollment)'}
                      </strong>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500">Tenure:</span>{' '}
                      <strong className="text-[#011F39]">
                        {startDate || '—'} → {expiryDate || '—'}
                      </strong>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#34516D] mb-1">
                      Administrative Notes (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Enrolled directly at district office..."
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#DCE4EC] bg-white focus:outline-none focus:border-[#06294D] transition"
                    />
                  </div>
                </div>

                {/* Declarations */}
                <div className="p-3 rounded-xl border border-[#DCE4EC] bg-white space-y-2">
                  <label className="flex items-start gap-2 cursor-pointer text-xs text-[#34516D]">
                    <input
                      type="checkbox"
                      checked={agreedConstitution}
                      onChange={(e) => setAgreedConstitution(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#062744] mt-0.5"
                    />
                    <span>I verify that the member agrees to the Terms &amp; Constitution of HRSJM.</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer text-xs text-[#34516D]">
                    <input
                      type="checkbox"
                      checked={agreedVerification}
                      onChange={(e) => setAgreedVerification(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#062744] mt-0.5"
                    />
                    <span>I confirm all entered member details are verified for direct active enrollment.</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Stepper Footer Controls */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-[#DCE4EC] bg-[#FAF7F0] flex items-center justify-between gap-3 shrink-0">
            <div>
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2 rounded-xl border border-[#DCE4EC] bg-white hover:bg-slate-100 text-xs font-bold text-[#34516D] transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-[#DCE4EC] bg-white hover:bg-slate-100 text-xs font-bold text-[#718096] transition cursor-pointer shadow-xs"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#718096] hidden sm:inline mr-2">
                Step {currentStep} of 3
              </span>

              {currentStep < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2.5 rounded-xl bg-[#062744] hover:bg-[#011F39] text-[#FAD465] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span>
                    {currentStep === 1 ? 'Next: Address Info' : 'Next: Organization Info'}
                  </span>
                  <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-[#062744] hover:bg-[#011F39] text-[#FAD465] border border-[#FAD465]/60 text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <CheckCircle2 size={16} />
                  <span>{isSubmitting ? 'Saving Member...' : 'Save Member'}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
