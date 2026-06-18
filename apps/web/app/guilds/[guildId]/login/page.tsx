import LoginForm from './LoginForm';
import styles from './page.module.css';
import { redirect } from 'next/navigation';

type PageProps = {
  params: Promise<{
    guildId: string;
  }>;
};

export default async function GuildLoginPage({ params }: PageProps) {
  const { guildId } = await params;
  if (guildId != "1372970709730594957")
    redirect(`/guilds/1372970709730594957/login`);
  

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.eyebrow}>MIDPARE BOT ADMIN</p>
        <h1>서버 관리 로그인</h1>
        <p className={styles.description}>
          이 서버의 관리 페이지에 접근하려면 비밀번호를 입력하세요.
        </p>

        <LoginForm guildId={guildId} />
      </section>
    </main>
  );
}