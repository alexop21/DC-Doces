/**
 * GlobalStyle.ts
 * Reset básico + fundo com "glow" radial, replicando o padrão visual
 * do protótipo (`body { background: var(--bg-glow), var(--cream); }`).
 *
 * As fontes (Fraunces, Plus Jakarta Sans, Space Mono, e Cormorant Garamond +
 * Manrope do tema "Cinza Sofisticado") são carregadas no <head> do index.html.
 */
import { createGlobalStyle } from 'styled-components';

export const GlobalStyle = createGlobalStyle`
  *{
    box-sizing: border-box;
  }

  html, body, #root {
    margin: 0;
    padding: 0;
    min-height: 100vh;
  }

  body{
    background: ${({ theme }) => theme.bgGlow}, ${({ theme }) => theme.colors.cream};
    font-family: ${({ theme }) => theme.fonts.body};
    color: ${({ theme }) => theme.colors.ink};
  }

  h1, h2, h3, h4, h5 {
    font-family: ${({ theme }) => theme.fonts.display};
  }

  button {
    font-family: inherit;
  }

  /* Acessibilidade: foco visível para navegação via teclado */
  a:focus-visible,
  button:focus-visible,
  input:focus-visible,
  select:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.pinkDeep};
    outline-offset: 2px;
  }
`;
