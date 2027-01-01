export function filtrarServicos(servicos, filtro) {
    if (filtro === 'pago') return servicos.filter(s => s.pago);
    return servicos.filter(s => !s.pago && (filtro === 'todos' || s.status === filtro));
}

function ehAcerto(observacao) {
    const texto = (observacao || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return /\bprestacao\s+de\s+contas?\b/i.test(texto);
}

function centavos(valor) {
    return Math.round(Number(valor) * 100);
}

export function resumirMarceneiros(marceneiros, servicos, pagamentos, filtro) {
    const resumos = new Map(marceneiros.map(m => [m.id, {
        nome: m.nome, terceirizado: m.terceirizado === true,
        producao: 0, numServicos: 0, saldo: 0,
        ultimoAcerto: '', vales: 0, lancamentos: [], totalServicos: 0, totalPagamentos: 0
    }]));

    // O saldo geral mantém a regra original, independente do filtro e da baixa.
    for (const s of servicos) {
        const resumo = resumos.get(s.marceneiro_id);
        if (resumo && s.status === 'concluido') resumo.totalServicos += centavos(s.valor);
    }
    for (const s of filtrarServicos(servicos, filtro)) {
        const resumo = resumos.get(s.marceneiro_id);
        if (!resumo) continue;
        resumo.producao += centavos(s.valor);
        resumo.numServicos++;
    }
    for (const p of pagamentos) {
        const resumo = resumos.get(p.marceneiro_id);
        if (!resumo) continue;
        resumo.totalPagamentos += centavos(p.valor);
        if (ehAcerto(p.observacao) && p.data > resumo.ultimoAcerto) {
            resumo.ultimoAcerto = p.data;
        }
    }

    // As datas de pagamento são dias em AAAA-MM-DD. O dia do acerto já foi fechado.
    for (const p of pagamentos) {
        const resumo = resumos.get(p.marceneiro_id);
        if (!resumo || p.data <= resumo.ultimoAcerto) continue;
        resumo.vales += centavos(p.valor);
        resumo.lancamentos.push(p);
    }
    for (const resumo of resumos.values()) {
        resumo.saldo = resumo.totalServicos - resumo.totalPagamentos;
        resumo.lancamentos.sort((a, b) => a.data.localeCompare(b.data));
    }
    return [...resumos.values()];
}
