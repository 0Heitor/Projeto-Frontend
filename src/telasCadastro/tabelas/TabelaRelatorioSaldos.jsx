import { Button, Container, Spinner, Table, Modal, Col, FloatingLabel, Form, Card, Row, Pagination, ButtonGroup, Badge } from "react-bootstrap";
import { useSelector, useDispatch } from "react-redux";
import { buscarFinanceiros, exportarFinanceiros } from "../../redux/redutores/financeiroReducer.js";
import ESTADO from "../../recursos/estado";
import { toast } from "react-toastify";
import { useRef, useEffect, useState, useMemo } from "react";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const MAX_BOTOES_PAGINA = 10;

const formatarMoeda = (valor) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0);
};

const formatarDataBr = (dataString) => {
    if (!dataString) return "-";
    const str = String(dataString);
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
        const [ano, mes, dia] = str.slice(0, 10).split("-");
        return `${dia}/${mes}/${ano}`;
    }
    const data = new Date(dataString);
    if (Number.isNaN(data.getTime())) return "-";
    return data.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
};

export default function TabelaRelatorioSaldos(props) {
    const { estado, mensagem, financeiros = [], totalRegistros = 0 } = useSelector(state => state.financeiro);

    const [modoVisualizacao, setModoVisualizacao] = useState("tabela"); // "tabela" ou "grafico"
    const [mostrarDetalhes, setMostrarDetalhes] = useState(false);
    const [itemSelecionado, setItemSelecionado] = useState(null);
    const [exportando, setExportando] = useState(false);

    const totalValido = totalRegistros > 0 ? totalRegistros : (financeiros?.length || 1);
    const totalDePaginas = Math.max(1, Math.ceil(totalValido / props.itensPorPagina));
    const sucessoExibido = useRef(false);
    const dispatch = useDispatch();

    const manipulaMudanca = (evento) => {
        const { name, value } = evento.target;

        if (name === "data_vencimento_inicial") {
            const dataFinalAtual = props.filtros.data_vencimento || "";
            const novaDataFinal =
                value && (!dataFinalAtual || dataFinalAtual < value)
                    ? value
                    : dataFinalAtual;

            props.setFiltros({
                ...props.filtros,
                data_vencimento_inicial: value,
                data_vencimento: novaDataFinal
            });
            return;
        }

        if (name === "data_vencimento") {
            const dataInicialAtual = props.filtros.data_vencimento_inicial || "";
            const dataFinalAjustada =
                value && dataInicialAtual && value < dataInicialAtual
                    ? dataInicialAtual
                    : value;

            props.setFiltros({
                ...props.filtros,
                data_vencimento: dataFinalAjustada
            });
            return;
        }

        if (name.includes('.')) {
            const [objetoPai, objetoFilho] = name.split('.');
            props.setFiltros({
                ...props.filtros,
                [objetoPai]: {
                    ...props.filtros[objetoPai],
                    [objetoFilho]: value
                }
            });
        } else {
            props.setFiltros({
                ...props.filtros,
                [name]: value
            });
        }
    };

    function abrirDetalhes(item) {
        setItemSelecionado(item);
        setMostrarDetalhes(true);
    }

    function buscarComFiltro() {
        props.setPaginaAtual(1);
        dispatch(buscarFinanceiros({
            ...props.filtros,
            limit: props.itensPorPagina,
            offset: 0
        }));
    }

    function mudarPagina(numero) {
        const paginaSegura = Math.min(Math.max(1, numero), totalDePaginas);
        props.setPaginaAtual(paginaSegura);
        dispatch(buscarFinanceiros({
            ...props.filtros,
            limit: props.itensPorPagina,
            offset: props.itensPorPagina * (paginaSegura - 1)
        }));
    }

    function mudarQtdItens(novaQuantidade) {
        const qtd = Number(novaQuantidade);
        props.setItensPorPagina(qtd);
        props.setPaginaAtual(1);
        dispatch(buscarFinanceiros({
            ...props.filtros,
            limit: qtd,
            offset: 0
        }));
    }

    const acionarDownload = async (formato) => {
        if (exportando) return;
        const toastId = `exportar-saldos-${formato}`;

        try {
            setExportando(true);
            toast.info(
                <div className="d-flex align-items-center">
                    <Spinner animation="border" size="sm" className="me-2" />
                    <span>Gerando relatório de saldos em {formato === "pdf" ? "PDF" : "Excel"}...</span>
                </div>,
                { toastId, autoClose: false }
            );

            const { limit, offset, ...filtrosRelatorio } = props.filtros || {};

            const resultado = await dispatch(
                exportarFinanceiros({
                    ...filtrosRelatorio,
                    formato
                })
            ).unwrap();

            toast.dismiss(toastId);
            if (resultado?.status === false) {
                toast.error(resultado.mensagem || "Erro ao gerar o relatório de saldos.");
            } else {
                toast.success(resultado?.mensagem || "Download concluído!", { autoClose: 2500 });
            }
        } catch (erro) {
            toast.dismiss(toastId);
            toast.error(erro?.mensagem || erro?.message || "Erro ao exportar o relatório de saldos.");
        } finally {
            setExportando(false);
        }
    };

    const exportarExcel = () => acionarDownload("excel");
    const exportarPDF = () => acionarDownload("pdf");

    useEffect(() => {
        dispatch(buscarFinanceiros({
            ...props.filtros,
            limit: props.itensPorPagina,
            offset: props.itensPorPagina * (props.paginaAtual - 1)
        }));
    }, [dispatch, props.paginaAtual, props.itensPorPagina]);

    useEffect(() => {
        if (estado === ESTADO.PENDENTE) {
            sucessoExibido.current = false;
            toast.info(
                <div className="d-flex align-items-center">
                    <Spinner animation="border" size="sm" className="me-2" />
                    <span>Sincronizando relatório de saldos...</span>
                </div>,
                { toastId: "processando-rel-saldos", autoClose: false, theme: "colored" }
            );
        } else if (estado === ESTADO.ERRO) {
            toast.dismiss("processando-rel-saldos");
            toast.error(`Ops! ${mensagem}`, { toastId: "erro-rel-saldos", theme: "dark" });
        } else if (estado === ESTADO.OCIOSO) {
            toast.dismiss("processando-rel-saldos");
            if (!sucessoExibido.current) {
                toast.success("Relatório de saldos carregado!", { toastId: "sucesso-carga-rel-saldos", autoClose: 2000 });
                sucessoExibido.current = true;
            }
        }
    }, [estado, mensagem]);

    const renderizarBadgeStatus = (status) => {
        const statusUpper = status?.toUpperCase();
        switch (statusUpper) {
            case 'PAGO':
                return <Badge bg="success"><i className="bi bi-check-circle me-1"></i>PAGO</Badge>;
            case 'ATRASADO':
                return <Badge bg="danger"><i className="bi bi-exclamation-triangle me-1"></i>ATRASADO</Badge>;
            default:
                return <Badge bg="warning" text="dark"><i className="bi bi-clock me-1"></i>PENDENTE</Badge>;
        }
    };

    const calcularJanelaPaginas = () => {
        if (totalDePaginas <= MAX_BOTOES_PAGINA) {
            return { inicio: 1, fim: totalDePaginas };
        }

        const metade = Math.floor(MAX_BOTOES_PAGINA / 2);
        let inicio = props.paginaAtual - metade;
        let fim = inicio + MAX_BOTOES_PAGINA - 1;

        if (inicio < 1) {
            inicio = 1;
            fim = MAX_BOTOES_PAGINA;
        }

        if (fim > totalDePaginas) {
            fim = totalDePaginas;
            inicio = Math.max(1, totalDePaginas - MAX_BOTOES_PAGINA + 1);
        }

        return { inicio, fim };
    };

    const { inicio: paginaInicio, fim: paginaFim } = calcularJanelaPaginas();

    let itensPaginacao = [];
    for (let numero = paginaInicio; numero <= paginaFim; numero++) {
        itensPaginacao.push(
            <Pagination.Item key={numero} active={numero === props.paginaAtual} onClick={() => mudarPagina(numero)}>
                {numero}
            </Pagination.Item>
        );
    }

    const metricasGraficos = useMemo(() => {
        const saldoPorVencimento = {};
        const saldoPorOrigem = {};
        const saldoPorFormaPagamento = {};
        const saldoPorStatus = { PAGO: 0, PENDENTE: 0, ATRASADO: 0 };

        for (const item of financeiros) {
            const valor = Number(item.valor_total) || 0;
            const vencimentoStr = formatarDataBr(item.data_vencimento || item.criado);
            const origem = item.origem_tipo ? String(item.origem_tipo).toUpperCase() : "OUTROS";
            const pagamento = item.forma_pagamento ? String(item.forma_pagamento).toUpperCase() : "N/D";
            const status = (item.status || "PENDENTE").toUpperCase();

            // 1. Saldo por data de vencimento
            saldoPorVencimento[vencimentoStr] = (saldoPorVencimento[vencimentoStr] || 0) + valor;

            // 2. Saldo por origem (VENDA / LOCAÇÃO)
            saldoPorOrigem[origem] = (saldoPorOrigem[origem] || 0) + valor;

            // 3. Saldo por forma de pagamento
            saldoPorFormaPagamento[pagamento] = (saldoPorFormaPagamento[pagamento] || 0) + valor;

            // 4. Saldo por status financeiro
            saldoPorStatus[status] = (saldoPorStatus[status] || 0) + valor;
        }

        const dadosSaldoVencimento = {
            labels: Object.keys(saldoPorVencimento),
            datasets: [
                {
                    label: "Saldo por Vencimento (R$)",
                    data: Object.values(saldoPorVencimento),
                    backgroundColor: "rgba(13, 110, 253, 0.7)",
                    borderColor: "rgba(13, 110, 253, 1)",
                    borderWidth: 1,
                },
            ],
        };

        const dadosOrigem = {
            labels: Object.keys(saldoPorOrigem),
            datasets: [
                {
                    label: "Valor por Origem (R$)",
                    data: Object.values(saldoPorOrigem),
                    backgroundColor: ["#0d6efd", "#198754", "#6c757d", "#0dcaf0"],
                },
            ],
        };

        const dadosFormaPagamento = {
            labels: Object.keys(saldoPorFormaPagamento),
            datasets: [
                {
                    label: "Valor por Pagamento (R$)",
                    data: Object.values(saldoPorFormaPagamento),
                    backgroundColor: [
                        "#198754",
                        "#0dcaf0",
                        "#0d6efd",
                        "#ffc107",
                        "#6c757d",
                    ],
                },
            ],
        };

        const dadosStatus = {
            labels: Object.keys(saldoPorStatus),
            datasets: [
                {
                    label: "Total por Status (R$)",
                    data: Object.values(saldoPorStatus),
                    backgroundColor: ["#198754", "#ffc107", "#dc3545"],
                },
            ],
        };

        return {
            dadosSaldoVencimento,
            dadosOrigem,
            dadosFormaPagamento,
            dadosStatus,
        };
    }, [financeiros]);

    return (
        <Container className="mt-4 p-4 shadow-sm bg-white rounded border" style={{ opacity: estado === ESTADO.PENDENTE ? 0.7 : 1 }}>

            {/* CABEÇALHO COM BOTÕES DE DOWNLOAD E ALTERNÂNCIA */}
            <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3 flex-wrap gap-3">
                <div>
                    <h2 className="text-primary mb-0"><i className="bi bi-file-earmark-bar-graph me-2"></i> Relatório de Saldos</h2>
                    <small className="text-muted">Acompanhamento de contas a receber, gráficos e exportação</small>
                </div>

                <div className="d-flex align-items-center gap-2 flex-wrap">
                    <ButtonGroup className="shadow-sm">
                        <Button
                            variant={modoVisualizacao === "tabela" ? "primary" : "outline-primary"}
                            onClick={() => setModoVisualizacao("tabela")}
                        >
                            <i className="bi bi-table me-1"></i> Tabela
                        </Button>
                        <Button
                            variant={modoVisualizacao === "grafico" ? "primary" : "outline-primary"}
                            onClick={() => setModoVisualizacao("grafico")}
                        >
                            <i className="bi bi-bar-chart-fill me-1"></i> Gráfico
                        </Button>
                    </ButtonGroup>

                    <Button
                        variant="outline-success"
                        className="d-flex align-items-center shadow-sm"
                        onClick={exportarExcel}
                        disabled={exportando}
                        title="Baixar Excel"
                    >
                        <i className="bi bi-file-earmark-excel-fill fs-5 me-1"></i> {exportando ? "Gerando..." : "Excel"}
                    </Button>
                    <Button
                        variant="outline-danger"
                        className="d-flex align-items-center shadow-sm"
                        onClick={exportarPDF}
                        disabled={exportando}
                        title="Baixar PDF"
                    >
                        <i className="bi bi-file-earmark-pdf-fill fs-5 me-1"></i> {exportando ? "Gerando..." : "PDF"}
                    </Button>
                </div>
            </div>

            {/* SEÇÃO DE FILTROS */}
            <Card className="mb-4 border-0 shadow-sm bg-light">
                <Card.Body>
                    <h5 className="mb-3 text-secondary">
                        <i className="bi bi-funnel"></i> Filtros do Relatório
                    </h5>
                    <Row className="g-2">
                        <Col md={2}>
                            <FloatingLabel label="Código">
                                <Form.Control
                                    type="number"
                                    name="id"
                                    value={props.filtros.id || ""}
                                    onChange={manipulaMudanca}
                                    placeholder="ID"
                                />
                            </FloatingLabel>
                        </Col>
                        <Col md={2}>
                            <FloatingLabel label="Nome do Cliente">
                                <Form.Control
                                    name="nome"
                                    value={props.filtros.nome || ""}
                                    onChange={manipulaMudanca}
                                    placeholder="Cliente"
                                />
                            </FloatingLabel>
                        </Col>
                        <Col md={2}>
                            <FloatingLabel label="Origem Tipo">
                                <Form.Select name="origem_tipo" value={props.filtros.origem_tipo || ""} onChange={manipulaMudanca}>
                                    <option value="">Todos</option>
                                    <option value="LOCAÇÃO">Locação</option>
                                    <option value="VENDA">Venda</option>
                                </Form.Select>
                            </FloatingLabel>
                        </Col>
                        <Col md={2}>
                            <FloatingLabel label="Venc. Inicial">
                                <Form.Control
                                    type="date"
                                    name="data_vencimento_inicial"
                                    value={props.filtros.data_vencimento_inicial || ""}
                                    onChange={manipulaMudanca}
                                />
                            </FloatingLabel>
                        </Col>
                        <Col md={2}>
                            <FloatingLabel label="Venc. Final">
                                <Form.Control
                                    type="date"
                                    name="data_vencimento"
                                    min={props.filtros.data_vencimento_inicial || undefined}
                                    value={props.filtros.data_vencimento || ""}
                                    onChange={manipulaMudanca}
                                />
                            </FloatingLabel>
                        </Col>
                        <Col md={2}>
                            <FloatingLabel label="Status">
                                <Form.Select name="status" value={props.filtros.status || ""} onChange={manipulaMudanca}>
                                    <option value="">Todos</option>
                                    <option value="PENDENTE">Pendente</option>
                                    <option value="PAGO">Pago</option>
                                    <option value="ATRASADO">Atrasado</option>
                                </Form.Select>
                            </FloatingLabel>
                        </Col>
                        <Col md={2}>
                            <FloatingLabel label="Ativo">
                                <Form.Select name="ativo" value={props.filtros.ativo || ""} onChange={manipulaMudanca}>
                                    <option value="">Todos</option>
                                    <option value="true">Sim</option>
                                    <option value="false">Não</option>
                                </Form.Select>
                            </FloatingLabel>
                        </Col>
                        <Col md={2} className="d-flex align-items-center">
                            <Button variant="primary" className="w-100 py-3 shadow-sm" onClick={buscarComFiltro}>
                                <i className="bi bi-search me-1"></i> Filtrar
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {/* RENDERIZAÇÃO CONDICIONAL: TABELA OU GRÁFICO */}
            {modoVisualizacao === "tabela" ? (
                <div className="table-responsive shadow-sm rounded border">
                    <Table hover className="mb-0">
                        <thead className="table-dark">
                            <tr>
                                <th className="text-center">Cód.</th>
                                <th>Cliente</th>
                                <th>Origem / Pagamento</th>
                                <th>Valor Total</th>
                                <th className="text-center">Vencimento</th>
                                <th className="text-center">Data Pagto.</th>
                                <th className="text-center">Status</th>
                                <th className="text-center">Detalhes</th>
                            </tr>
                        </thead>
                        <tbody>
                            {financeiros && financeiros.length > 0 ? (
                                financeiros.map((item) => (
                                    <tr key={item.id} className="align-middle">
                                        <td className="text-center fw-bold text-primary">#{item.id}</td>
                                        <td>
                                            <div className="fw-bold text-dark">{item.cliente?.nome || `Cliente #${item.cliente?.id}`}</div>
                                            {item.cliente?.cpf_cnpj && <small className="text-muted">{item.cliente.cpf_cnpj}</small>}
                                        </td>
                                        <td>
                                            <Badge bg="secondary" className="me-2">{item.origem_tipo}</Badge>
                                            <small className="text-muted d-block mt-1">
                                                <i className="bi bi-credit-card me-1"></i>{item.forma_pagamento || 'N/D'}
                                            </small>
                                        </td>
                                        <td className="fw-bold text-success">
                                            {formatarMoeda(item.valor_total)}
                                        </td>
                                        <td className="text-center fw-semibold">
                                            {formatarDataBr(item.data_vencimento)}
                                        </td>
                                        <td className="text-center text-muted">
                                            {formatarDataBr(item.data_pagamento)}
                                        </td>
                                        <td className="text-center">
                                            {renderizarBadgeStatus(item.status)}
                                        </td>
                                        <td className="text-center">
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                className="rounded-pill px-3"
                                                onClick={() => abrirDetalhes(item)}
                                            >
                                                <i className="bi bi-info-circle me-1"></i> Ver
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="8" className="text-center py-4 text-muted">
                                        Nenhum registro financeiro encontrado para este relatório.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </Table>

                    {/* RODAPÉ E PAGINAÇÃO */}
                    <div className="d-flex justify-content-between align-items-center p-3 bg-light border-top flex-wrap gap-2">
                        <div className="text-muted small">
                            Exibindo <strong>{financeiros?.length || 0}</strong> de <strong>{totalRegistros || 0}</strong> registros
                        </div>

                        <Pagination className="mb-0 shadow-sm">
                            <Pagination.First onClick={() => mudarPagina(1)} disabled={props.paginaAtual === 1} />
                            <Pagination.Prev onClick={() => mudarPagina(props.paginaAtual - 1)} disabled={props.paginaAtual === 1} />
                            {paginaInicio > 1 && <Pagination.Ellipsis disabled />}
                            {itensPaginacao}
                            {paginaFim < totalDePaginas && <Pagination.Ellipsis disabled />}
                            <Pagination.Next onClick={() => mudarPagina(props.paginaAtual + 1)} disabled={props.paginaAtual === totalDePaginas} />
                            <Pagination.Last onClick={() => mudarPagina(totalDePaginas)} disabled={props.paginaAtual === totalDePaginas} />
                        </Pagination>

                        <div className="d-flex align-items-center gap-2 border-start ps-3">
                            <span className="small text-muted">Itens por página:</span>
                            <Form.Select
                                size="sm"
                                style={{ width: '80px', cursor: 'pointer' }}
                                value={props.itensPorPagina}
                                onChange={(e) => mudarQtdItens(e.target.value)}
                            >
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                            </Form.Select>
                        </div>
                    </div>
                </div>
            ) : (
                /* EXIBIÇÃO EM GRÁFICO */
                <Row className="g-4">
                    <Col md={6}>
                        <Card className="border-0 shadow-sm p-3 h-100">
                            <div style={{ height: "320px" }}>
                                <Bar
                                    data={metricasGraficos.dadosSaldoVencimento}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            title: { display: true, text: "Saldo por Data de Vencimento (R$)" },
                                        },
                                    }}
                                />
                            </div>
                        </Card>
                    </Col>

                    <Col md={6}>
                        <Card className="border-0 shadow-sm p-3 h-100">
                            <div style={{ height: "320px" }}>
                                <Doughnut
                                    data={metricasGraficos.dadosOrigem}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            legend: { position: "right" },
                                            title: { display: true, text: "Saldo por Origem (Venda / Locação)" },
                                        },
                                    }}
                                />
                            </div>
                        </Card>
                    </Col>

                    <Col md={6}>
                        <Card className="border-0 shadow-sm p-3 h-100">
                            <div style={{ height: "320px" }}>
                                <Bar
                                    data={metricasGraficos.dadosFormaPagamento}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            title: { display: true, text: "Saldo por Forma de Pagamento (R$)" },
                                        },
                                    }}
                                />
                            </div>
                        </Card>
                    </Col>

                    <Col md={6}>
                        <Card className="border-0 shadow-sm p-3 h-100">
                            <div style={{ height: "320px" }}>
                                <Doughnut
                                    data={metricasGraficos.dadosStatus}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            legend: { position: "right" },
                                            title: { display: true, text: "Valor por Status (Pago / Pendente / Atrasado)" },
                                        },
                                    }}
                                />
                            </div>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* MODAL DE DETALHES DO TÍTULO */}
            <Modal show={mostrarDetalhes} onHide={() => setMostrarDetalhes(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title><i className="bi bi-info-circle me-2"></i> Detalhes do Título #{itemSelecionado?.id}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Row className="g-3 mb-3">
                        <Col md={6}>
                            <strong>Cliente:</strong> {itemSelecionado?.cliente?.nome || `Cliente #${itemSelecionado?.cliente?.id}`}
                        </Col>
                        <Col md={6}>
                            <strong>Valor Total:</strong> {formatarMoeda(itemSelecionado?.valor_total)}
                        </Col>
                        <Col md={6}>
                            <strong>Origem:</strong> {itemSelecionado?.origem_tipo || '-'}
                        </Col>
                        <Col md={6}>
                            <strong>Forma de Pagamento:</strong> {itemSelecionado?.forma_pagamento || '-'}
                        </Col>
                        <Col md={6}>
                            <strong>Data de Vencimento:</strong> {formatarDataBr(itemSelecionado?.data_vencimento)}
                        </Col>
                        <Col md={6}>
                            <strong>Data de Pagamento:</strong> {formatarDataBr(itemSelecionado?.data_pagamento)}
                        </Col>
                        <Col md={12}>
                            <strong>Descrição:</strong> {itemSelecionado?.descricao || 'Sem descrição'}
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setMostrarDetalhes(false)}>Fechar</Button>
                </Modal.Footer>
            </Modal>

        </Container>
    );
}