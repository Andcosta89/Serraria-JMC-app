import test from 'node:test';
import assert from 'node:assert/strict';
import { resumirMarceneiros } from '../financeiro.js';

const equipe = [{ id: 1, nome: 'Dedé' }, { id: 2, nome: 'Cleirton' }];
const servicos = [
    ...Array.from({ length: 18 }, () => ({ marceneiro_id: 1, status: 'concluido', valor: '75.00' })),
    { marceneiro_id: 1, status: 'pendente', valor: 50 },
    { marceneiro_id: 1, status: 'andamento', valor: 100 },
    { marceneiro_id: 1, status: 'concluido', pago: true, valor: 300 },
    { marceneiro_id: 2, status: 'concluido', valor: 90 }
];

test('a produção segue a lista de serviços e o saldo geral independe do filtro', () => {
    for (const [filtro, quantidade, centavos] of [
        ['todos', 20, 150000], ['concluido', 18, 135000], ['pago', 1, 30000],
        ['pendente', 1, 5000], ['andamento', 1, 10000]
    ]) {
        const [resumo] = resumirMarceneiros(equipe, servicos, [], filtro);
        assert.equal(resumo.numServicos, quantidade);
        assert.equal(resumo.producao, centavos);
        assert.equal(resumo.saldo, 165000);
    }
});

test('cada acerto fecha o dia inteiro e só entram os vales posteriores do mesmo marceneiro', () => {
    const pagamentos = [
        { marceneiro_id: 1, data: '2026-11-07', valor: '50.01' },
        { marceneiro_id: 1, data: '2026-10-24', valor: 200, observacao: 'Prestação de contas' },
        { marceneiro_id: 2, data: '2026-10-31', valor: 50, observacao: 'PRESTACAO DE CONTAS' },
        { marceneiro_id: 1, data: '2026-10-24', valor: 30 },
        { marceneiro_id: 1, data: '2026-10-31', valor: '49.99', observacao: 'Pagamento semanal' },
        { marceneiro_id: 1, data: '2026-09-26', valor: 70, observacao: 'Prestação de contas' }
    ];
    const [a, b] = resumirMarceneiros(equipe, servicos, pagamentos, 'todos');
    assert.equal(a.ultimoAcerto, '2026-10-24');
    assert.equal(a.vales, 10000);
    assert.deepEqual(a.lancamentos.map(p => p.data), ['2026-10-31', '2026-11-07']);
    assert.equal(a.saldo, 125000);
    assert.equal(b.ultimoAcerto, '2026-10-31');
    assert.equal(b.vales, 0);
});

test('o resumo pessoal usa apenas o marceneiro da sessão e conserva os totais do histórico', () => {
    const pagamentos = [
        { marceneiro_id: 1, data: '2026-10-24', valor: 300, observacao: 'Prestação de contas' },
        { marceneiro_id: 1, data: '2026-10-31', valor: 100 },
        { marceneiro_id: 2, data: '2026-11-07', valor: 200 }
    ];
    const pessoal = resumirMarceneiros([equipe[0]], servicos, pagamentos, 'todos');
    const [admin] = resumirMarceneiros(equipe, servicos, pagamentos, 'todos');
    assert.deepEqual(pessoal, [admin]);
    assert.equal(pessoal[0].totalPagamentos, 40000);
    assert.equal(pessoal[0].totalServicos, 165000);
    assert.equal(pessoal[0].vales, 10000);
    assert.equal(pessoal[0].saldo, 125000);
});

test('sem acerto, soma todo o histórico de pagamentos, mesmo sem serviços', () => {
    const [a, b] = resumirMarceneiros(equipe, [], [
        { marceneiro_id: 1, data: '2026-10-31', valor: 10, observacao: null },
        { marceneiro_id: 1, data: '2026-11-07', valor: 30 }
    ], 'todos');
    assert.equal(a.vales, 4000);
    assert.equal(a.saldo, -4000);
    assert.equal(b.producao, 0);
    assert.equal(b.vales, 0);
});
