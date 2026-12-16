import './globals.css';
import NavBar from '../components/NavBar';

export const metadata = {
  title: '智能报修小助手',
  description: '办公设备报修登记、状态跟踪与 AI 排查建议',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen">
        <NavBar />
        <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6">{children}</main>
      </body>
    </html>
  );
}
