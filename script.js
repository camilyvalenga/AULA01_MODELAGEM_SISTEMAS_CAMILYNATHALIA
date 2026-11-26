// Molde do pedido do nosso cliente Adamastor
class PedidoAcai {
    constructor(nome, telefone, bairro, tamanho, precoBase, adicionais, taxaEntrega, totalFinal) {
        this.nome = nome;
        this.telefone = telefone;
        this.bairro = bairro;
        this.tamanho = tamanho;
        this.precoBase = precoBase;
        this.adicionais = adicionais;
        this.taxaEntrega = taxaEntrega;
        this.totalFinal = totalFinal;
    }
}

const listaDePedidos = [];
const CHAVE_STORAGE = "sistema_pedidos_acaiteria_v5";
let meuModalConfirmacao;

// Inicializa o modal do Bootstrap quando a página abre
window.addEventListener('DOMContentLoaded', () => {
    meuModalConfirmacao = new bootstrap.Modal(document.getElementById('modalConfirmacao'));
    carregarDoLocalStorage();
    renderizarTabela();
});

// Salvando no navegador para não perder nada
function salvarNoLocalStorage() {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(listaDePedidos));
}

// Carregando dados salvos anteriormente
function carregarDoLocalStorage() {
    const dadosSalvos = localStorage.getItem(CHAVE_STORAGE);
    if (dadosSalvos) {
        const produtosObjetos = JSON.parse(dadosSalvos);
        produtosObjetos.forEach((p) => {
            const pedido = new PedidoAcai(
                p.nome, p.telefone, p.bairro, p.tamanho, 
                p.precoBase, p.adicionais, p.taxaEntrega, p.totalFinal
            );
            listaDePedidos.push(pedido);
        });
    }
}

const formPedido = document.getElementById("pedido-form");
const botaoLimparTabela = document.getElementById("limpar-tabela");
const campoBusca = document.getElementById("campo-busca");
const divMensagemErro = document.getElementById("mensagem-erro");
const checkboxesAdicionais = document.querySelectorAll(".adicional-checkbox");

// Mostra o erro bonito direto na tela sem usar alert()
function mostrarErroInline(mensagem) {
    if (divMensagemErro) {
        divMensagemErro.textContent = mensagem;
        divMensagemErro.classList.remove("d-none");
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => {
            divMensagemErro.classList.add("d-none");
        }, 4500);
    }
}

// Validação dos limites de adicionais exigidos pelo Adamastor (C1)
checkboxesAdicionais.forEach(checkbox => {
    checkbox.addEventListener("change", () => {
        const tamanhoSelecionado = document.querySelector('input[name="tamanho"]:checked');
        
        if (!tamanhoSelecionado) {
            mostrarErroInline("Ops! Escolha o tamanho do copo antes de selecionar os adicionais.");
            checkbox.checked = false;
            return;
        }

        const limiteMaximo = tamanhoSelecionado.value === "300" ? 2 : 4;
        const totalMarcados = document.querySelectorAll('.adicional-checkbox:checked').length;

        if (totalMarcados > limiteMaximo) {
            mostrarErroInline(`Atenção! O copo de ${tamanhoSelecionado.value}ml só permite no máximo ${limiteMaximo} adicionais.`);
            checkbox.checked = false;
        }
    });
});

// Se o cliente trocar o tamanho do copo depois de marcar, a gente valida de novo
document.querySelectorAll('input[name="tamanho"]').forEach(radio => {
    radio.addEventListener("change", () => {
        const limiteMaximo = radio.value === "300" ? 2 : 4;
        const selecionados = document.querySelectorAll('.adicional-checkbox:checked');
        
        if (selecionados.length > limiteMaximo) {
            mostrarErroInline(`O copo de ${radio.value}ml aceita até ${limiteMaximo} adicionais. Alguns itens extras foram desmarcados.`);
            for (let i = limiteMaximo; i < selecionados.length; i++) {
                selecionados[i].checked = false;
            }
        }
    });
});

// Enviando o formulário e calculando tudo certinho (C2, C4, C5)
formPedido.addEventListener("submit", function (event) {
    event.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const telefone = document.getElementById("telefone").value.trim();
    const bairro = document.getElementById("bairro").value;
    const tamanhoRadio = document.querySelector('input[name="tamanho"]:checked');

    // Validação de campos obrigatórios (C4)
    if (!nome || !telefone || !bairro) {
        mostrarErroInline("Preencha todos os campos obrigatórios: Nome, Telefone com DDD e Bairro!");
        return;
    }

    if (!tamanhoRadio) {
        mostrarErroInline("Selecione o tamanho do copo!");
        return;
    }

    divMensagemErro.classList.add("d-none");

    const tamanho = tamanhoRadio.value;
    const precoBase = parseFloat(tamanhoRadio.getAttribute("data-preco"));

    const adicionais = [];
    document.querySelectorAll('.adicional-checkbox:checked').forEach(cb => {
        adicionais.push(cb.value);
    });

    // Cálculo da taxa de entrega: R$ 5,00 se for o Centro (Balsa Nova Sede), senão R$ 10,00
    const taxaEntrega = bairro.includes("Centro") ? 5.00 : 10.00;
    const totalFinal = precoBase + taxaEntrega;

    const novoPedido = new PedidoAcai(nome, telefone, bairro, tamanho, precoBase, adicionais, taxaEntrega, totalFinal);

    listaDePedidos.push(novoPedido);
    salvarNoLocalStorage();
    renderizarTabela();

    formPedido.reset();
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
});

// Busca dinâmica na tabela
if (campoBusca) {
    campoBusca.addEventListener("input", () => {
        renderizarTabela();
    });
}

function obterPedidosFiltrados() {
    const termo = campoBusca ? campoBusca.value.toLowerCase().trim() : "";
    return listaDePedidos.filter(p => 
        p.nome.toLowerCase().includes(termo) || p.bairro.toLowerCase().includes(termo)
    );
}

// Remover um item usando o Modal Customizado (C3)
function solicitarRemocao(indexReal) {
    const textoModal = document.getElementById("modal-confirmacao-texto");
    const btnConfirmar = document.getElementById("btn-modal-confirmar");

    textoModal.textContent = `Tem certeza que deseja excluir o pedido de "${listaDePedidos[indexReal].nome}"?`;
    
    btnConfirmar.onclick = function () {
        listaDePedidos.splice(indexReal, 1);
        salvarNoLocalStorage();
        renderizarTabela();
        meuModalConfirmacao.hide();
    };

    meuModalConfirmacao.show();
}

// Limpar todos os pedidos com modal
if (botaoLimparTabela) {
    botaoLimparTabela.addEventListener("click", () => {
        const textoModal = document.getElementById("modal-confirmacao-texto");
        const btnConfirmar = document.getElementById("btn-modal-confirmar");

        textoModal.textContent = "Tem certeza que deseja limpar todos os registros do caixa?";
        
        btnConfirmar.onclick = function () {
            listaDePedidos.length = 0;
            salvarNoLocalStorage();
            renderizarTabela();
            meuModalConfirmacao.hide();
        };

        meuModalConfirmacao.show();
    });
}

// Renderizando a tabela na tela do sistema
function renderizarTabela() {
    const tbody = document.querySelector("#tabela-pedidos tbody");
    const mensagemVazia = document.getElementById("mensagem-vazia");
    const contador = document.getElementById("contador-pedidos");
    if (!tbody) return;
    
    tbody.innerHTML = "";
    const filtrados = obterPedidosFiltrados();

    if (contador) contador.textContent = `${filtrados.length} pedido(s)`;

    if (filtrados.length === 0) {
        if (mensagemVazia) mensagemVazia.style.display = "block";
    } else {
        if (mensagemVazia) mensagemVazia.style.display = "none";
    }

    filtrados.forEach((pedido) => {
        const indexReal = listaDePedidos.indexOf(pedido);
        const tr = document.createElement("tr");

        let tagsAdicionais = pedido.adicionais.length > 0 
            ? pedido.adicionais.map(ad => `<span class="badge-adicional">${ad}</span>`).join(" ")
            : `<span class="text-muted small">Nenhum adicional</span>`;

        tr.innerHTML = `
            <td>
                <strong>${pedido.nome}</strong><br>
                <small class="text-muted"><i class="fas fa-phone me-1"></i>${pedido.telefone}</small>
            </td>
            <td>
                <span class="badge bg-light text-dark border">${pedido.bairro}</span>
                <br><small class="text-muted">Taxa: R$ ${pedido.taxaEntrega.toFixed(2)}</small>
            </td>
            <td>
                <strong>Copo ${pedido.tamanho}ml</strong> (R$ ${pedido.precoBase.toFixed(2)})<br>
                <div class="mt-1">${tagsAdicionais}</div>
            </td>
            <td>
                <strong class="text-success fs-6">R$ ${pedido.totalFinal.toFixed(2)}</strong>
            </td>
            <td>
                <button class="btn btn-outline-danger btn-sm" onclick="solicitarRemocao(${indexReal})">
                    <i class="fas fa-trash-alt"></i> Excluir
                </button>
            </td>
        `;

        tbody.appendChild(tr);
    });

    const totalCaixa = filtrados.reduce((acc, p) => acc + p.totalFinal, 0);
    const totalCaixaEl = document.getElementById("total-caixa");
    if (totalCaixaEl) {
        totalCaixaEl.textContent = `Total no Caixa: R$ ${totalCaixa.toFixed(2)}`;
    }
}