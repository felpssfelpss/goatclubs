# Spec — [Nome da Funcionalidade]

- **Status:** Rascunho | Em Revisão | Aprovado | Implementado
- **Fase:** Fase 1 | Fase 2 | Fase 3
- **Módulo:** `src/modules/<dominio>/`
- **Tabelas relacionadas:** `tabela_a`, `tabela_b`
- **ADRs relacionados:** `docs/sdd/adr/...`

---

## 1. Objetivo

Descreva claramente o problema resolvido e o valor entregue ao usuário/administrador.

---

## 2. Requisitos Funcionais

- [ ] RF-01: ...
- [ ] RF-02: ...

---

## 3. Regras de Negócio e Edge Cases

- O que acontece quando os dados estão vazios (Empty State)?
- Quais campos são opcionais?
- Quais permissões são exigidas no servidor (Visitante vs Admin vs Membro)?
- Existem regras de exclusão em cascata ou avisos de integridade?

---

## 4. Contrato de Dados (Banco / Zod / API)

- Alterações necessárias no schema Neon (`docs/sdd/03-database-schema.md` + `db/migrations/`).
- Schemas Zod principais.
- Server Actions ou Route Handlers envolvidos.

---

## 5. Interface e UX

- Rotas afetadas (públicas e `/admin`).
- Responsividade (desktop, tablet, mobile).
- Skeletons, toasts, confirmações destrutivas e atalhos de teclado.

---

## 6. Critérios de Aceite e Verificação

- [ ] Critério verificável 1
- [ ] Critério verificável 2
- [ ] Testes automatizados cobrindo regras centrais
- [ ] `tsc --noEmit`, lint e `next build` passando sem erros
