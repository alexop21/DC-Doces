/**
 * components/AuthLayout.tsx
 * Estrutura visual compartilhada entre Login e Cadastro:
 * marca "DC Doces" no topo, card central com o formulário e
 * rodapé com as informações de contato da confeitaria.
 */
import { ReactNode } from 'react';
import styled from 'styled-components';

const Screen = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
`;

const Brand = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 28px;
`;

const Mark = styled.div`
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: ${({ theme }) => theme.colors.plum};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.goldLight};
  font-family: ${({ theme }) => theme.fonts.display};
  font-weight: 700;
  font-size: 22px;
  transform: rotate(-4deg);
  box-shadow: 0 4px 0 ${({ theme }) => theme.colors.gold};
`;

const BrandText = styled.div`
  h1 {
    font-family: ${({ theme }) => theme.fonts.display};
    font-size: 24px;
    margin: 0;
    font-weight: 700;
    color: ${({ theme }) => theme.colors.plum};
  }

  span {
    display: block;
    font-size: 11px;
    color: ${({ theme }) => theme.colors.muted};
    text-transform: uppercase;
    letter-spacing: 1.5px;
    margin-top: 2px;
  }
`;

const Card = styled.main`
  width: 100%;
  max-width: 420px;
  background: ${({ theme }) => theme.colors.paper};
  border: 1px solid ${({ theme }) => theme.colors.line};
  border-radius: ${({ theme }) => theme.radius};
  box-shadow: 0 30px 60px -30px rgba(60, 23, 48, 0.35);
  padding: 32px 28px;

  @media (max-width: 480px) {
    padding: 26px 20px;
  }
`;

const Title = styled.h2`
  font-family: ${({ theme }) => theme.fonts.display};
  font-size: 21px;
  margin: 0 0 6px;
  color: ${({ theme }) => theme.colors.ink};
`;

const Subtitle = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.colors.muted};
  margin: 0 0 24px;
  line-height: 1.5;
`;

const Footer = styled.footer`
  margin-top: 28px;
  text-align: center;
  font-size: 12px;
  color: ${({ theme }) => theme.colors.muted};
  line-height: 1.6;

  strong {
    color: ${({ theme }) => theme.colors.plum};
  }
`;

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <Screen>
      <Brand>
        <Mark aria-hidden="true">DC</Mark>
        <BrandText>
          <h1>DC Doces</h1>
          <span>Confeitaria Artesanal</span>
        </BrandText>
      </Brand>

      <Card>
        <Title>{title}</Title>
        <Subtitle>{subtitle}</Subtitle>
        {children}
      </Card>

      <Footer>
        Fale com a gente: <strong>(47) 9999-9999</strong>
        <br />
        contato@dcdoces.com.br
      </Footer>
    </Screen>
  );
}
