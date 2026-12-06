import { Button, Container, Spinner, Table, Modal, Col, FloatingLabel, Form, Card, Row, Pagination, ButtonGroup, Badge } from "react-bootstrap";
import { useSelector, useDispatch } from "react-redux";
import { buscarLocacoes, exportarLocacoes } from "../../redux/redutores/locacaoReducer";
import ESTADO from "../../recursos/estado";
import { toast } from "react-toastify";
import { useRef, useEffect, useState, useMemo } from "react";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const MAX_BOTOES_PAGINA = 10;

const formatarDataBr = (valorData) => {
    if (!valorData) return "---";
    const str = String(valorData);
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
        const [ano, mes, dia] = str.slice(0, 10).split("-");
        return `${dia}/${mes}/${ano}`;
    }
    const d = new Date(valorData);
    return Number.isNaN(d.getTime()) ? "---" : d.toLocaleDateString("pt-BR");
};

export default function TabelaRelatorioLocacoes(props) {
    const { estado, mensagem, locacoes = [], totalRegistros = 0 } = useSelector(state => state.locacao);

    const [modoVisualizacao, setModoVisualizacao] = useState("tabela"); // "tabela" ou "grafico"
    const [mostrarItens, setMostrarItens] = useState(false);
    const [locacaoSelecionada, setLocacaoSelecionada] = useState(null);
    const [exportando, setExportando] = useState(false);

    const totalValido = totalRegistros > 0 ? totalRegistros : (locacoes?.length || 1);
    const totalDePaginas = Math.max(1, Math.ceil(totalValido / props.itensPorPagina));
    const sucessoExibido = useRef(false);
    const dispatch = useDispatch();

    const manipulaMudanca = (evento) => {
        const { name, value } = evento.target;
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

    function abrirItens(locacao) {
        setLocacaoSelecionada(locacao);
        setMostrarItens(true);
    }

    function buscarComFiltro() {
        props.setPaginaAtual(1);
        dispatch(buscarLocacoes({
            ...props.filtros,
            limit: props.itensPorPagina,
            offset: 0
        }));
    }

    function mudarPagina(numero) {
        props.setPaginaAtual(numero);
        dispatch(buscarLocacoes({
            ...props.filtros,
            limit: props.itensPorPagina,
            offset: props.itensPorPagina * (numero - 1)
        }));
    }

    function mudarQtdItens(quantidade) {
        props.setItensPorPagina(parseInt(quantidade, 10));
        props.setPaginaAtual(1);
    }

    const acionarDownload = async (formato) => {
        if (exportando) return;
        const toastId = `exportar-locacoes-${formato}`;

        try {
            setExportando(true);
            toast.info(
                <div className="d-flex align-items-center">
                    <Spinner animation="border" size="sm" className="me-2" />
                    <span>Gerando relatório de locações em {formato === "pdf" ? "PDF" : "Excel"}...</span>
                </div>,
                { toastId, autoClose: false }
            );

            const { limit, offset, ...filtrosRelatorio } = props.filtros || {};

            const resultado = await dispatch(
                exportarLocacoes({
                    ...filtrosRelatorio,
                    formato
                })
            ).unwrap();

            toast.dismiss(toastId);
            if (resultado?.status === false) {
                toast.error(resultado.mensagem || "Erro ao gerar o relatório de locações.");
            } else {
                toast.success(resultado?.mensagem || "Download concluído!", { autoClose: 2500 });
            }
        } catch (erro) {
            toast.dismiss(toastId);
            toast.error(erro?.mensagem || erro?.message || "Erro ao exportar o relatório de locações.");
        } finally {
            setExportando(false);
        }
    };

    const exportarExcel = () => acionarDownload("excel");
    const exportarPDF = () => acionarDownload("pdf");

    useEffect(() => {
        dispatch(buscarLocacoes({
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
                    <span>Sincronizando relatório de locações...</span>
                </div>,
                { toastId: "processando-rel-loc", autoClose: false, theme: "colored" }
            );
        } else if (estado === ESTADO.ERRO) {
            toast.dismiss("processando-rel-loc");
            toast.error(`Ops! ${mensagem}`, { toastId: "erro-rel-loc", theme: "dark" });
        } else if (estado === ESTADO.OCIOSO) {
            toast.dismiss("processando-rel-loc");
            if (!sucessoExibido.current) {
                toast.success("Relatório de locações carregado!", { toastId: "sucesso-carga-rel-loc", autoClose: 2000 });
                sucessoExibido.current = true;
            }
        }
    }, [estado, mensagem]);

    const renderBadgeStatus = (status) => {
        const cores = {
            'AGENDADA': 'secondary',
            'ENTREGUE': 'primary',
            'CONCLUIDA': 'success',
            'CANCELADA': 'danger'
        };
        return <Badge bg={cores[status] || 'dark'} className="p-2">{status || 'PENDENTE'}</Badge>;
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
        const valorPorEntrega = {};
        const valorPorStatus = {};
        const qtdPorTipoCacamba = {};
        const valorPorCliente = {};

        for (const locacao of locacoes) {
            const valor = Number(locacao.valor_total) || 0;
            const dataRef = locacao.data_entrega || locacao.data_pedido || locacao.criado_em;
            const dataFormatada = dataRef ? formatarDataBr(dataRef) : "Sem data";
            const status = (locacao.status || "AGENDADA").toUpperCase();
            const nomeCliente =
                locacao.cliente?.nome ||
                locacao.cliente?.razao_social ||
                `Cliente #${locacao.cliente?.id || "?"}`;

            // 1. Valor de locações por data de entrega/pedido
            valorPorEntrega[dataFormatada] = (valorPorEntrega[dataFormatada] || 0) + valor;

            // 2. Valor total por status da locação
            valorPorStatus[status] = (valorPorStatus[status] || 0) + valor;

            // 3. Valor por cliente (top 5)
            valorPorCliente[nomeCliente] = (valorPorCliente[nomeCliente] || 0) + valor;

            // 4. Quantidade de caçambas/itens por tipo de caçamba
            if (Array.isArray(locacao.itens)) {
                for (const item of locacao.itens) {
                    const tipoCacamba =
                        item.cacamba?.tipoCacamba?.descricao ||
                        item.cacamba?.tipoCacamba?.nome ||
                        (item.cacamba?.id ? `Caçamba #${item.cacamba.id}` : `Item #${item.itc_cac_id || "?"}`);
                    const qtd = Number(item.quantidade || 1);
                    qtdPorTipoCacamba[tipoCacamba] = (qtdPorTipoCacamba[tipoCacamba] || 0) + qtd;
                }
            }
        }

        const dadosLocacoesDia = {
            labels: Object.keys(valorPorEntrega),
            datasets: [
                {
                    label: "Total em Locações (R$)",
                    data: Object.values(valorPorEntrega),
                    backgroundColor: "rgba(13, 110, 253, 0.7)",
                    borderColor: "rgba(13, 110, 253, 1)",
                    borderWidth: 1,
                },
            ],
        };

        const dadosStatus = {
            labels: Object.keys(valorPorStatus),
            datasets: [
                {
                    label: "Valor por Status (R$)",
                    data: Object.values(valorPorStatus),
                    backgroundColor: ["#6c757d", "#0d6efd", "#198754", "#dc3545", "#ffc107"],
                },
            ],
        };

        const topTiposCacamba = Object.entries(qtdPorTipoCacamba)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const dadosTiposCacamba = {
            labels: topTiposCacamba.map(([tipo]) => tipo),
            datasets: [
                {
                    label: "Quantidade locada",
                    data: topTiposCacamba.map(([, qtd]) => qtd),
                    backgroundColor: "rgba(25, 135, 84, 0.75)",
                    borderColor: "rgba(25, 135, 84, 1)",
                    borderWidth: 1,
                },
            ],
        };

        const topClientes = Object.entries(valorPorCliente)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const dadosTopClientes = {
            labels: topClientes.map(([nome]) => nome),
            datasets: [
                {
                    label: "Valor Locado (R$)",
                    data: topClientes.map(([, total]) => total),
                    backgroundColor: [
                        "#0d6efd",
                        "#198754",
                        "#0dcaf0",
                        "#ffc107",
                        "#6c757d",
                    ],
                },
            ],
        };

        return {
            dadosLocacoesDia,
            dadosStatus,
            dadosTiposCacamba,
            dadosTopClientes,
        };
    }, [locacoes]);

    return (
        <Container className="mt-4 p-4 shadow-sm bg-white rounded border" style={{ opacity: estado === ESTADO.PENDENTE ? 0.5 : 1 }}>

            {/* CABEÇALHO COM BOTÕES DE DOWNLOAD E ALTERNÂNCIA */}
            <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3 flex-wrap gap-3">
                <div>
                    <h2 className="text-primary mb-0"><i className="bi bi-file-earmark-bar-graph me-2"></i> Relatório de Locações</h2>
                    <small className="text-muted">Acompanhamento analítico, gráficos e exportação de locações</small>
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
                            <FloatingLabel label="Nº da Locação">
                                <Form.Control
                                    name="id"
                                    type="number"
                                    placeholder="ID"
                                    value={props.filtros.id || ''}
                                    onChange={manipulaMudanca}
                                />
                            </FloatingLabel>
                        </Col>

                        <Col md={2}>
                            <FloatingLabel label="Cliente">
                                <Form.Control
                                    name="cliente.nome"
                                    placeholder="Nome do cliente"
                                    value={props.filtros.cliente?.nome || ''}
                                    onChange={manipulaMudanca}
                                />
                            </FloatingLabel>
                        </Col>

                        <Col md={2}>
                            <FloatingLabel label="Status">
                                <Form.Select
                                    name="status"
                                    value={props.filtros.status || ''}
                                    onChange={manipulaMudanca}
                                >
                                    <option value="">Todos</option>
                                    <option value="AGENDADA">AGENDADA</option>
                                    <option value="ENTREGUE">ENTREGUE</option>
                                    <option value="CONCLUIDA">CONCLUIDA</option>
                                    <option value="CANCELADA">CANCELADA</option>
                                </Form.Select>
                            </FloatingLabel>
                        </Col>

                        <Col md={2}>
                            <FloatingLabel label="Entrega Início">
                                <Form.Control
                                    name="dataInicio"
                                    type="date"
                                    value={props.filtros.dataInicio || ''}
                                    onChange={manipulaMudanca}
                                />
                            </FloatingLabel>
                        </Col>

                        <Col md={2}>
                            <FloatingLabel label="Entrega Fim">
                                <Form.Control
                                    name="dataFim"
                                    type="date"
                                    value={props.filtros.dataFim || ''}
                                    onChange={manipulaMudanca}
                                />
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
                        <thead className="table-dark text-center">
                            <tr className="align-middle" style={{ height: '60px' }}>
                                <th className="px-4">ID</th>
                                <th className="text-start">Cliente</th>
                                <th className="text-start">Endereço de Entrega</th>
                                <th>Entrega</th>
                                <th>Retirada Prev.</th>
                                <th>Status</th>
                                <th>Valor Total</th>
                                <th>Caçambas</th>
                            </tr>
                        </thead>
                        <tbody>
                            {locacoes.length > 0 ? (
                                locacoes.map((locacao) => (
                                    <tr key={locacao.id} className="align-middle text-center" style={{ height: '70px' }}>
                                        <td className="px-4 fw-bold text-primary">#{locacao.id}</td>
                                        <td className="text-start">
                                            <div className="fw-bold text-dark">{locacao.cliente?.nome || 'N/D'}</div>
                                        </td>
                                        <td className="text-start text-truncate" style={{ maxWidth: '220px' }} title={locacao.endereco_entrega}>
                                            {locacao.endereco_entrega || '---'}
                                        </td>
                                        <td>{formatarDataBr(locacao.data_entrega || locacao.data_pedido)}</td>
                                        <td>{formatarDataBr(locacao.data_retirada_prevista)}</td>
                                        <td>{renderBadgeStatus(locacao.status)}</td>
                                        <td>
                                            <Badge bg="success" className="p-2 fs-6" style={{ minWidth: '120px' }}>
                                                R$ {parseFloat(locacao.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                            </Badge>
                                        </td>
                                        <td>
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                className="rounded-pill px-3"
                                                onClick={() => abrirItens(locacao)}
                                            >
                                                <i className="bi bi-truck me-1"></i> {locacao.itens?.length || 0} Caçambas
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="8" className="text-center py-4 text-muted">
                                        Nenhuma locação encontrada com os filtros selecionados.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </Table>

                    {/* RODAPÉ E PAGINAÇÃO */}
                    <div className="d-flex justify-content-between align-items-center p-3 bg-light border-top flex-wrap gap-2">
                        <div className="text-muted small">
                            Exibindo <strong>{locacoes.length}</strong> de <strong>{totalRegistros}</strong> locações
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
                                    data={metricasGraficos.dadosLocacoesDia}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            title: { display: true, text: "Valor de Locações por Data (R$)" },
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
                                            title: { display: true, text: "Valor por Status da Locação" },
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
                                    data={metricasGraficos.dadosTiposCacamba}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        indexAxis: "y",
                                        plugins: {
                                            title: { display: true, text: "Top Caçambas / Itens Locados (Quantidade)" },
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
                                    data={metricasGraficos.dadosTopClientes}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            legend: { position: "right" },
                                            title: { display: true, text: "Top 5 Clientes por Valor Locado (R$)" },
                                        },
                                    }}
                                />
                            </div>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* MODAL PARA VISUALIZAR DETALHES E ITENS DA CAÇAMBA */}
            <Modal show={mostrarItens} onHide={() => setMostrarItens(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title><i className="bi bi-list-check me-2"></i> Detalhes da Locação #{locacaoSelecionada?.id}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <h6 className="text-secondary border-bottom pb-2 mb-3">Cronograma de Prazos</h6>
                    <Row className="mb-4 text-center g-2">
                        <Col xs={6} md={3}>
                            <Card className="bg-light border-0 p-2">
                                <small className="text-muted fw-bold">Pedido Realizado</small>
                                <span className="small">
                                    {locacaoSelecionada?.data_pedido ? new Date(locacaoSelecionada.data_pedido).toLocaleString('pt-BR') : '---'}
                                </span>
                            </Card>
                        </Col>
                        <Col xs={6} md={3}>
                            <Card className="bg-light border-0 p-2">
                                <small className="text-muted fw-bold">Entrega Fixada</small>
                                <span className="small text-primary fw-bold">
                                    {formatarDataBr(locacaoSelecionada?.data_entrega)}
                                </span>
                            </Card>
                        </Col>
                        <Col xs={6} md={3}>
                            <Card className="bg-light border-0 p-2">
                                <small className="text-muted fw-bold">Retirada Prevista</small>
                                <span className="small text-warning fw-bold">
                                    {formatarDataBr(locacaoSelecionada?.data_retirada_prevista)}
                                </span>
                            </Card>
                        </Col>
                        <Col xs={6} md={3}>
                            <Card className="bg-light border-0 p-2">
                                <small className="text-muted fw-bold">Retirada Real</small>
                                <span className="small text-success fw-bold">
                                    {locacaoSelecionada?.data_retirada_real ? formatarDataBr(locacaoSelecionada.data_retirada_real) : 'Sem Retirada'}
                                </span>
                            </Card>
                        </Col>
                    </Row>

                    <h6 className="text-secondary border-bottom pb-2 mb-3">Caçambas Vinculadas</h6>
                    <Table striped bordered hover responsive className="mb-0">
                        <thead className="table-light text-center">
                            <tr>
                                <th>Código Caçamba</th>
                                <th>Status do Item</th>
                                <th>Retirada Real</th>
                                <th className="text-end">Valor Unitário</th>
                            </tr>
                        </thead>
                        <tbody className="text-center">
                            {locacaoSelecionada?.itens?.map((item, index) => (
                                <tr key={index}>
                                    <td className="fw-bold text-secondary">Caçamba #{item.cacamba?.id || item.itc_cac_id}</td>
                                    <td>
                                        <Badge bg={item.status_item === 'RETIRADA' || item.status_item === 'CONCLUIDA' ? 'success' : 'secondary'}>
                                            {item.status_item || 'AGENDADA'}
                                        </Badge>
                                    </td>
                                    <td>
                                        {item.data_retirada_real ? formatarDataBr(item.data_retirada_real) : '---'}
                                    </td>
                                    <td className="text-end fw-bold text-dark">
                                        R$ {parseFloat(item.cacamba?.tipoCacamba?.preco || 0).toFixed(2)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setMostrarItens(false)}>Fechar</Button>
                </Modal.Footer>
            </Modal>

        </Container>
    );
}