import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fiverr 提现计算器",
  description: "实时比较 Payoneer、PayPal 中国银行卡和 PayPal 香港银行卡的 Fiverr 提现到账金额。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
