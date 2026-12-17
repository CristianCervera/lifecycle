import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { MessageCircleOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChatThread } from '../../components/ChatThread';
import { Avatar, Card } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useChat, useChatActions } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';

/** The user's chat with their instructor. */
export function MessagesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const chat = useChat(true);
  const { send, read } = useChatActions();
  const unread = chat.data?.messages.some((m) => !m.mine && !m.readAt);

  // Opening the conversation marks the instructor's messages as read
  useEffect(() => {
    if (unread && !read.isPending) read.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);

  if (chat.isLoading) return <SectionLoader />;
  const instructor = chat.data?.instructor;

  if (!instructor) {
    return (
      <Card className="flex flex-col items-center gap-3 py-14 text-center">
        <MessageCircleOff className="size-10 text-primary" />
        <h1 className="font-display text-2xl font-bold">{t('chat.title')}</h1>
        <p className="max-w-sm text-muted">{t('chat.noInstructor')}</p>
      </Card>
    );
  }

  const name = `${instructor.firstName} ${instructor.lastName}`.trim();
  return (
    <div className="flex h-[calc(100dvh-13rem)] flex-col lg:h-[calc(100dvh-6rem)]">
      <header className="mb-3 flex items-center gap-3">
        <Avatar name={name} src={instructor.avatarPath} className="size-12 rounded-full" />
        <div>
          <h1 className="font-display text-2xl font-bold leading-tight">{name}</h1>
          <p className="text-sm text-muted">{t('chat.yourInstructor')}</p>
        </div>
      </header>
      <Card className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
        <ChatThread
          messages={chat.data?.messages}
          empty={t('chat.empty', { name: instructor.firstName })}
          placeholder={t('chat.placeholder')}
          sending={send.isPending}
          onSend={(body) => send.mutateAsync({ body }).catch((err) => toast(errorMessage(err)!, 'error'))}
          onOpenDay={(date) => navigate(`/log/${date}`)}
        />
      </Card>
    </div>
  );
}
