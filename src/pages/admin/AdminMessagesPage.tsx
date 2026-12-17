import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, MessageCircle, Search, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChatThread } from '../../components/ChatThread';
import { Avatar, Card } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useAdminConversations, useAdminUserActions, useAdminUserChat } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { cn } from '../../lib/cn';
import { formatDate, shiftIso, todayIso } from '../../lib/dates';
import type { Conversation } from '../../lib/types';

const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();

/** «Ana Ruiz» or «Ana Ruiz con Luis» for linked accounts. */
function useTitle() {
  const { t } = useTranslation();
  return (c: Conversation) => {
    const [first, ...rest] = c.people;
    const main = first ? fullName(first) : '';
    return rest.length ? `${main} ${t('chat.linkedWith', { name: rest.map((p) => p.firstName).join(', ') })}` : main;
  };
}

/** Time of the last message: hour today, «Yesterday», or the date. */
function useWhen() {
  const { t, i18n } = useTranslation();
  return (iso: string) => {
    const d = new Date(iso);
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (day === todayIso()) return d.toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' });
    if (day === shiftIso(todayIso(), -1)) return t('common.yesterday');
    return formatDate(day, 'd MMM', i18n.language);
  };
}

/** Staff inbox: every conversation with the people they accompany, and the selected one. */
export function AdminMessagesPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const conversations = useAdminConversations(true);
  const [query, setQuery] = useState('');
  const title = useTitle();
  const when = useWhen();

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (conversations.data ?? []).filter((c) => !q || c.people.some((p) => fullName(p).toLowerCase().includes(q)));
  }, [conversations.data, query]);
  const selected = conversations.data?.find((c) => c.userId === id || c.id === id);

  return (
    <div className="flex h-[calc(100dvh-13rem)] flex-col lg:h-[calc(100dvh-6rem)]">
      <header className={cn('mb-4', id && 'hidden lg:block')}>
        <h1 className="font-display text-3xl font-bold">{t('chat.inboxTitle')}</h1>
        <p className="text-muted">{t('chat.inboxSubtitle')}</p>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Conversation list (on mobile, only when none is open) */}
        <Card className={cn('flex min-h-0 flex-col gap-3 p-3 sm:p-4', id && 'hidden lg:flex')}>
          <label className="relative">
            <span className="sr-only">{t('chat.inboxSearch')}</span>
            <Search className="pointer-events-none absolute z-10 left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('chat.inboxSearch')}
              className="glass-clear min-h-11 w-full rounded-full py-2.5 pl-11 pr-4 text-base focus:outline-none focus:ring-4 focus:ring-primary/20 sm:text-sm"
            />
          </label>
          {conversations.isLoading ? (
            <SectionLoader />
          ) : !conversations.data?.length ? (
            <p className="px-2 py-10 text-center text-sm text-muted">{t('chat.inboxEmpty')}</p>
          ) : (
            <ul aria-label={t('chat.conversations')} className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-1">
              {list.map((c) => {
                const active = selected?.id === c.id;
                const first = c.people[0]!;
                const preview = c.lastMessage
                  ? `${c.lastMessage.mine ? `${t('chat.you')}: ` : c.lastMessage.fromUser && c.people.length > 1 ? `${c.lastMessage.fromUser}: ` : ''}${c.lastMessage.body}`
                  : t('chat.noMessagesYet');
                return (
                  <li key={c.id}>
                    <Link
                      to={`/admin/messages/${c.userId}`}
                      aria-current={active ? 'page' : undefined}
                      className={cn('flex min-h-11 items-center gap-3 rounded-[1.25rem] p-2.5 transition-colors', active ? 'bg-primary-soft' : 'hover:bg-ink/[0.04]')}
                    >
                      <Avatar name={fullName(first)} src={first.avatarPath} className="size-12 rounded-full" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-2">
                          <span className={cn('flex-1 truncate', c.unread ? 'font-bold' : 'font-semibold')}>{title(c)}</span>
                          {c.lastMessage && <span className={cn('shrink-0 text-xs', c.unread ? 'font-bold text-accent' : 'text-muted')}>{when(c.lastMessage.createdAt)}</span>}
                        </span>
                        <span className="flex items-center gap-2">
                          <span className={cn('flex-1 truncate text-sm', c.unread ? 'font-semibold text-ink' : 'text-muted', !c.lastMessage && 'italic')}>{preview}</span>
                          {c.unread > 0 && (
                            <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-white" aria-label={t('chat.unread', { count: c.unread })}>
                              {c.unread > 9 ? '9+' : c.unread}
                            </span>
                          )}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Open conversation */}
        <div className={cn('min-h-0 flex-col', id ? 'flex' : 'hidden lg:flex')}>
          {selected ? (
            <Thread key={selected.id} conversation={selected} />
          ) : id && conversations.isLoading ? (
            <SectionLoader />
          ) : (
            <Card className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-muted">
              <MessageCircle className="size-10 text-primary" />
              <p>{id ? t('chat.notFound') : t('chat.inboxPick')}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Thread({ conversation }: { conversation: Conversation }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const title = useTitle();
  const userId = conversation.userId;
  const first = conversation.people[0]!;
  const chat = useAdminUserChat(userId, true);
  const actions = useAdminUserActions(userId);
  const unread = chat.data?.some((m) => !m.mine && !m.readAt);

  // Opening the conversation marks the user's messages as read
  useEffect(() => {
    if (unread && !actions.readChat.isPending) actions.readChat.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);

  return (
    <>
      <header className="mb-3 flex items-center gap-3">
        <Link to="/admin/messages" aria-label={t('common.back')} className="glass-clear grid size-11 shrink-0 place-items-center rounded-full text-primary lg:hidden">
          <ArrowLeft className="size-5" />
        </Link>
        <Avatar name={fullName(first)} src={first.avatarPath} className="size-12 rounded-full" />
        <h2 className="min-w-0 flex-1 truncate font-display text-xl font-bold leading-tight">{title(conversation)}</h2>
        <Link to={`/admin/users/${userId}`} className="glass-clear inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-primary">
          <UserRound className="size-4" /> <span className="hidden sm:inline">{t('chat.viewProfile')}</span>
        </Link>
      </header>
      <Card className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
        {chat.isLoading ? (
          <SectionLoader />
        ) : (
          <ChatThread
            messages={chat.data}
            empty={t('chat.emptyStaff', { name: first.firstName })}
            placeholder={t('chat.placeholderStaff', { name: first.firstName })}
            sending={actions.sendMessage.isPending}
            onSend={(body) => actions.sendMessage.mutateAsync({ body }).catch((err) => toast(errorMessage(err)!, 'error'))}
            onOpenDay={() => navigate(`/admin/users/${userId}`)}
          />
        )}
      </Card>
    </>
  );
}
