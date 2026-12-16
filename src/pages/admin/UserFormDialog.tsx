import { useEffect, useState, type FormEvent } from 'react';
import { GraduationCap, User as UserIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { InvitationLink } from '../../components/InvitationLink';
import { Button } from '../../components/ui/Button';
import { ChoiceGroup } from '../../components/ui/Choice';
import { Dialog } from '../../components/ui/Dialog';
import { SelectField, TextField } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useAdminUserActions, useInstructors, useInviteUser, type UserFormData } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { currentLanguage } from '../../i18n';
import type { Locale, ManageableRole, User } from '../../lib/types';
import { EMAIL_RE } from '../auth/validation';

interface UserFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** When given, the dialog edits this user; otherwise it creates (invites) a new one. */
  user?: User;
}

const initial = (user?: User): UserFormData => ({
  email: user?.email ?? '',
  firstName: user?.firstName ?? '',
  lastName: user?.lastName ?? '',
  locale: user?.locale ?? currentLanguage(),
  role: user?.role === 'ADMIN' ? 'ADMIN' : 'USER',
  adminId: user?.adminId ?? null,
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
  const create = useInviteUser();
  const { update } = useAdminUserActions(user?.id ?? '');
  const instructors = useInstructors(isSuper && open);
  const [form, setForm] = useState<UserFormData>(() => initial(user));
  const [touched, setTouched] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const mutation = editing ? update : create;

  useEffect(() => {
    if (open) {
      setForm(initial(user));
      setTouched(false);
      setFallbackUrl(null);
      create.reset();
      update.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user]);

  const set = <K extends keyof UserFormData>(key: K, value: UserFormData[K]) => setForm((f) => ({ ...f, [key]: value }));
  const emailError = touched && !EMAIL_RE.test(form.email.trim()) ? t('errors.email') : null;
  const nameError = touched && !form.firstName.trim() ? t('errors.required') : null;

  const payload = (): Partial<UserFormData> => {
    const data: UserFormData = { ...form, email: form.email.trim().toLowerCase(), firstName: form.firstName.trim(), lastName: form.lastName.trim() };
    if (!isSuper) {
      delete data.role;
      delete data.adminId;
    } else if (data.role === 'ADMIN') {
      delete data.adminId;
    }
    if (!editing) return data;
    // Only send what changed
    const base = initial(user);
    return Object.fromEntries(Object.entries(data).filter(([k, v]) => base[k as keyof UserFormData] !== v));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(form.email.trim()) || !form.firstName.trim()) return;
    if (editing) {
      const changes = payload();
      if (Object.keys(changes).length === 0) return onClose();
      update.mutate(changes, {
        onSuccess: (res) => {
          if (res.invitation && !res.invitation.emailSent && res.invitation.invitationUrl) return setFallbackUrl(res.invitation.invitationUrl);
          toast(res.invitation ? t('admin.newEmailInvitation') : t('admin.userUpdated'));
          onClose();
        },
      });
    } else {
      create.mutate(payload() as UserFormData, {
        onSuccess: (res) => {
          if (!res.emailSent && res.invitationUrl) return setFallbackUrl(res.invitationUrl);
          toast(t('admin.inviteSent', { email: form.email.trim() }));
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
      title={editing ? t('admin.editTitle', { name: user.firstName }) : form.role === 'ADMIN' ? t('admin.inviteInstructorTitle') : t('admin.inviteTitle')}
      description={editing ? undefined : form.role === 'ADMIN' ? t('admin.inviteInstructorText') : t('admin.inviteText')}
    >
      {fallbackUrl ? (
        <div className="flex flex-col gap-4">
          <InvitationLink url={fallbackUrl} />
          <Button onClick={onClose} className="self-end">
            {t('admin.done')}
          </Button>
        </div>
      ) : (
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

          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              {editing ? t('admin.saveChanges') : t('admin.inviteSubmit')}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
