import { useEffect, useState, type FormEvent } from 'react';
import { GraduationCap, KeyRound, User as UserIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { Button } from '../../components/ui/Button';
import { ChoiceGroup } from '../../components/ui/Choice';
import { Dialog } from '../../components/ui/Dialog';
import { PasswordField, SelectField, TextField } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useAdminUserActions, useCreateUser, useInstructors, type UserFormData } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { currentLanguage } from '../../i18n';
import type { Locale, ManageableRole, User } from '../../lib/types';
import { EMAIL_RE, isStrongPassword } from '../auth/validation';

/** Random strong password (letters + digits, no ambiguous characters) for staff to hand over. */
export function generatePassword(length = 12) {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all = letters + digits;
  const random = crypto.getRandomValues(new Uint32Array(length));
  const chars = Array.from(random, (n) => all[n % all.length]!);
  // Guarantee at least one letter and one digit
  chars[0] = letters[random[0]! % letters.length]!;
  chars[length - 1] = digits[random[length - 1]! % digits.length]!;
  return chars.join('');
}

interface UserFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** When given, the dialog edits this user; otherwise it creates a new account. */
  user?: User;
}

const initial = (user?: User): UserFormData => ({
  email: user?.email ?? '',
  firstName: user?.firstName ?? '',
  lastName: user?.lastName ?? '',
  locale: user?.locale ?? currentLanguage(),
  role: user?.role === 'ADMIN' ? 'ADMIN' : 'USER',
  adminId: user?.adminId ?? null,
  password: '',
});

/**
 * Create / edit an account.
 * - Superadmin: chooses the role (user or instructor) and the instructor of a user.
 * - Instructor (ADMIN role): manages only their own users (role and instructor are fixed).
 */
export function UserFormDialog({ open, onClose, user }: UserFormDialogProps) {
  const { t } = useTranslation();
  const { user: actor } = useAuth();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const isSuper = actor?.role === 'SUPERADMIN';
  const editing = !!user;
  const create = useCreateUser();
  const { update } = useAdminUserActions(user?.id ?? '');
  const instructors = useInstructors(isSuper && open);
  const [form, setForm] = useState<UserFormData>(() => initial(user));
  const [touched, setTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const mutation = editing ? update : create;

  useEffect(() => {
    if (open) {
      setForm(initial(user));
      setTouched(false);
      setShowPassword(false);
      create.reset();
      update.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user]);

  const set = <K extends keyof UserFormData>(key: K, value: UserFormData[K]) => setForm((f) => ({ ...f, [key]: value }));
  const emailError = touched && !EMAIL_RE.test(form.email.trim()) ? t('errors.email') : null;
  const nameError = touched && !form.firstName.trim() ? t('errors.required') : null;
  // Required when creating; optional when editing (empty = keep the current one)
  const passwordOk = editing ? !form.password || isStrongPassword(form.password) : isStrongPassword(form.password ?? '');
  const passwordError = touched && !passwordOk ? t('errors.passwordRules') : null;

  const payload = (): Partial<UserFormData> => {
    const data: UserFormData = { ...form, email: form.email.trim().toLowerCase(), firstName: form.firstName.trim(), lastName: form.lastName.trim() };
    if (!isSuper) {
      delete data.role;
      delete data.adminId;
    } else if (data.role === 'ADMIN') {
      delete data.adminId;
    }
    if (!data.password) delete data.password;
    if (!editing) return data;
    // Only send what changed
    const base = initial(user);
    return Object.fromEntries(Object.entries(data).filter(([k, v]) => base[k as keyof UserFormData] !== v));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(form.email.trim()) || !form.firstName.trim() || !passwordOk) return;
    if (editing) {
      const changes = payload();
      if (Object.keys(changes).length === 0) return onClose();
      update.mutate(changes, {
        onSuccess: () => {
          toast(changes.password ? t('admin.passwordChanged') : t('admin.userUpdated'));
          onClose();
        },
      });
    } else {
      create.mutate(payload() as UserFormData, {
        onSuccess: () => {
          toast(t('admin.created', { email: form.email.trim().toLowerCase() }));
          onClose();
        },
      });
    }
  };

  const instructorOptions = [
    { value: '', label: t('admin.noInstructor') },
    ...(instructors.data ?? [])
      .filter((i) => i.status !== 'DISABLED' || i.id === form.adminId)
      .map((i) => ({ value: i.id, label: `${i.firstName} ${i.lastName}`.trim() + (i.role === 'SUPERADMIN' ? ` (${t('admin.roles.SUPERADMIN')})` : '') })),
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? t('admin.editTitle', { name: user.firstName }) : form.role === 'ADMIN' ? t('admin.createInstructorTitle') : t('admin.createTitle')}
      description={editing ? undefined : t('admin.createText')}
    >
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          {mutation.error ? (
            <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
              {errorMessage(mutation.error)}
            </p>
          ) : null}

          {isSuper && (
            <ChoiceGroup<ManageableRole>
              label={t('admin.role')}
              value={form.role ?? 'USER'}
              onChange={(v) => set('role', v)}
              options={[
                { value: 'USER', title: t('admin.roles.USER'), desc: t('admin.roleHints.USER'), icon: <UserIcon className="size-5" /> },
                { value: 'ADMIN', title: t('admin.roles.ADMIN'), desc: t('admin.roleHints.ADMIN'), icon: <GraduationCap className="size-5" /> },
              ]}
            />
          )}

          <TextField label={t('auth.email')} type="email" autoComplete="off" autoCapitalize="none" spellCheck={false} value={form.email} onChange={(e) => set('email', e.target.value)} error={emailError} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label={t('auth.firstName')} value={form.firstName} onChange={(e) => set('firstName', e.target.value)} error={nameError} />
            <TextField label={`${t('auth.lastName')} (${t('common.optional')})`} value={form.lastName} onChange={(e) => set('lastName', e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label={t('admin.preferredLanguage')}
              value={form.locale}
              onChange={(e) => set('locale', e.target.value as Locale)}
              options={[
                { value: 'es', label: 'Español' },
                { value: 'en', label: 'English' },
              ]}
            />
            {isSuper && form.role === 'USER' && (
              <SelectField label={t('admin.instructor')} value={form.adminId ?? ''} onChange={(e) => set('adminId', e.target.value || null)} options={instructorOptions} />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <PasswordField
              label={editing ? `${t('admin.newPassword')} (${t('common.optional')})` : t('admin.initialPassword')}
              autoComplete="new-password"
              value={form.password ?? ''}
              onChange={(e) => set('password', e.target.value)}
              error={passwordError}
              hint={editing ? t('admin.newPasswordHint') : t('admin.initialPasswordHint')}
              revealed={showPassword}
            />
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary"
              onClick={() => {
                set('password', generatePassword());
                setShowPassword(true);
              }}
            >
              <KeyRound className="size-4" aria-hidden="true" /> {t('admin.generatePassword')}
            </button>
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              {editing ? t('admin.saveChanges') : t('admin.createSubmit')}
            </Button>
          </div>
        </form>
    </Dialog>
  );
}
