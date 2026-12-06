import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import ESTADO from '../../recursos/estado';
const API_URL = import.meta.env.VITE_API_URL;
let urlBaseConsulta = API_URL+'/api/contas-receber/consulta';
let urlBaseExportacao = API_URL+'/api/contas-receber/exportar';
let urlBase = API_URL+'/api/contas-receber';

function extrairNomeArquivo(contentDisposition, nomePadrao) {
    if (!contentDisposition) return nomePadrao;

    const matchUtf8 = contentDisposition.match(/filename\*=UTF-8''([^;\n]+)/i);
    if (matchUtf8 && matchUtf8[1]) {
        return decodeURIComponent(matchUtf8[1].replace(/['"]/g, '').trim());
    }

    const matchPadrao = contentDisposition.match(/filename="?([^";\n]+)"?/i);
    if (matchPadrao && matchPadrao[1]) {
        return matchPadrao[1].trim();
    }

    return nomePadrao;
}

export const buscarFinanceiros = createAsyncThunk('financeiros/buscarFinanceiros', async (financeiro) => {
    try{
        const resposta = await fetch(urlBaseConsulta, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(financeiro)
        }).catch(erro => {
            return{
                status: false,
                mensagem: 'Ocorreu um erro ao buscar o financeiro:' + erro.message
            }
        });
        if(resposta.ok){
            const dados = await resposta.json();
            return{
                status: dados.status,
                mensagem: dados.mensagem,
                listaFinanceiros: dados.listaFinanceiros,
                totalRegistros: dados.totalRegistros
            }
        }
        else{
            return{
                status: false,
                mensagem: 'Ocorreu um erro ao buscar os financeiros.',
                listaFinanceiros: [],
                totalRegistros: 0
            }
        }
    } 
    catch(erro){
        return{
            status: false,
            mensagem: 'Ocorreu um erro ao recuperar os financeiros da base de dados:' + erro.message,
            listaFinanceiros: [],
            totalRegistros: 0
        }
    }
});

export const atualizarFinanceiro = createAsyncThunk('financeiros/atualizar', async (financeiro) => {
    const resposta = await fetch(urlBase, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(financeiro)
    }).catch(erro => {
        return {
            status: false,
            mensagem: 'Ocorreu um erro ao atualizar o financeiro:' + erro.message
        }
    });
    if (resposta.ok) {
        const dados = await resposta.json();
        return {
            status: dados.status,
            mensagem: dados.mensagem,
            financeiro
        }
    }
    else{
        return{
            status: false,
            mensagem: 'Ocorreu um erro ao atualizar o financeiro.',
            financeiro
        }
    }
});

export const exportarFinanceiros = createAsyncThunk('financeiros/exportarFinanceiros', async (financeiro, { rejectWithValue }) => {
    try {
        const formatoNormalizado = String(financeiro.formato).toLowerCase() === 'pdf' ? 'pdf' : 'excel';
        const nomePadrao = formatoNormalizado === 'pdf' ? 'relatorio-saldos.pdf' : 'relatorio-saldos.csv';

        // Caso seu endpoint de exportação seja POST (mesmo padrão da sua consulta):
        const resposta = await fetch(urlBaseExportacao, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            //credentials: 'include', // mantém cookies HttpOnly, se sua API utilizar
            body: JSON.stringify(financeiro),
        });

        if (!resposta.ok) {
            let mensagemErro = 'Ocorreu um erro ao exportar o relatório de financeiros.';
            try {
                const erroJson = await resposta.json();
                if (erroJson?.mensagem || erroJson?.message) {
                    mensagemErro = erroJson.mensagem || erroJson.message;
                }
            } catch (_) {
            // resposta não era JSON; mantém mensagem padrão
            }

            return rejectWithValue({
                status: false,
                mensagem: mensagemErro,
            });
        }

        const blob = await resposta.blob();
        const disposition = resposta.headers.get('Content-Disposition');
        const nomeArquivo = extrairNomeArquivo(disposition, nomePadrao);

        // Dispara o download no navegador
        const urlBlob = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = urlBlob;
        link.download = nomeArquivo;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(urlBlob);

        return {
            status: true,
            mensagem: 'Relatório exportado com sucesso.',
            nomeArquivo,
        };
    } 
    catch (erro) {
        return rejectWithValue({
            status: false,
            mensagem: 'Ocorreu um erro ao exportar os financeiros: ' + erro.message,
        });
    }
});

const initialState = {
    estado: ESTADO.OCIOSO,
    mensagem: "",
    financeiros: [],
    totalRegistros: 0,
    carregando: false,
    exportando: false,
};

const financeiroSlice = createSlice({
    name: 'financeiro',
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
        .addCase(buscarFinanceiros.pending, (state, action) => {
            state.estado = ESTADO.PENDENTE;
            state.mensagem = "Buscando financeiros...";
        })
        .addCase(buscarFinanceiros.fulfilled, (state, action) => {
            if (action.payload.status) {
                state.estado = ESTADO.OCIOSO;
                state.mensagem = action.payload.mensagem;
                state.financeiros = action.payload.listaFinanceiros;
                state.totalRegistros = action.payload.totalRegistros;
            } else {
                state.estado = ESTADO.ERRO;
                state.mensagem = action.payload.mensagem;
            }
        })
        .addCase(buscarFinanceiros.rejected, (state, action) => {
            state.estado = ESTADO.ERRO;
            state.mensagem = action.error.message;
        })
        /*.addCase(adicionarFornecedor.fulfilled, (state, action) => {
            state.estado = ESTADO.OCIOSO;
            state.fornecedores.push(action.payload.fornecedor);
            state.mensagem = action.payload.mensagem;
            state.totalRegistros = action.payload.totalRegistros;
        })
        .addCase(adicionarFornecedor.pending, (state, action) => {
            state.estado = ESTADO.PENDENTE;
            state.mensagem = "Adicionando fornecedor...";
        })
        .addCase(adicionarFornecedor.rejected, (state, action) => {
            state.mensagem = "Erro ao adicionar o fornecedor: " + action.error.message;
            state.estado = ESTADO.ERRO;
        })*/
        .addCase(atualizarFinanceiro.fulfilled, (state, action) => {
            state.estado = ESTADO.OCIOSO;
            const indice = state.financeiros.findIndex(financeiro => financeiro.id === action.payload.financeiro.id);
            state.financeiros[indice] = action.payload.financeiro;
            state.mensagem = action.payload.mensagem;
            state.totalRegistros = action.payload.totalRegistros;
        })
        .addCase(atualizarFinanceiro.pending, (state, action) => {
            state.estado = ESTADO.PENDENTE;
            state.mensagem = "Atualizando financeiro...";
        })
        .addCase(atualizarFinanceiro.rejected, (state, action) => {
            state.mensagem = "Erro ao atualizar o financeiro: " + action.error.message;
            state.estado = ESTADO.ERRO;
        })
        /*.addCase(removerFornecedor.fulfilled, (state, action) => {
            state.estado = ESTADO.OCIOSO;
            state.mensagem = action.payload.mensagem;
            state.fornecedores = state.fornecedores.filter(fornecedor => fornecedor.id !== action.payload.fornecedor.id);
            state.totalRegistros = action.payload.totalRegistros;
        })
        .addCase(removerFornecedor.pending, (state, action) => {
            state.estado = ESTADO.PENDENTE;
            state.mensagem = "Removendo fornecedor...";
        })
        .addCase(removerFornecedor.rejected, (state, action) => {
            state.mensagem = "Erro ao remover o fornecedor: " + action.error.message;
            state.estado = ESTADO.ERRO;
        })*/
       .addCase(exportarFinanceiros.fulfilled, (state, action) => {
            state.estado = ESTADO.OCIOSO;
            state.exportando = true;
            state.mensagem = action.payload?.mensagem || 'Relatório exportado com sucesso.';
        })
        .addCase(exportarFinanceiros.rejected, (state, action) => {
            state.estado = ESTADO.ERRO;
            state.exportando = false;
            state.mensagem = action.payload?.mensagem || action.error?.message || 'Ocorreu um erro ao exportar o relatório.';
        })
    }
});

export default financeiroSlice.reducer;