import { Button, Container, Spinner, Table, Modal, Col, FloatingLabel, Form, Card, Row, Pagination, ButtonGroup, Badge } from "react-bootstrap";
import { useSelector, useDispatch } from "react-redux";
import { buscarCompras, exportarCompras } from "../../redux/redutores/compraReducer";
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

export default function TabelaRelatorioCompras(props) {
    const { estado, mensagem, compras = [], totalRegistros = 0 } = useSelector(state => state.compra);

    const [modoVisualizacao, setModoVisualizacao] = useState("tabela"); // "tabela" ou "grafico"
    const [mostrarItens, setMostrarItens] = useState(false);
    const [compraSelecionada, setCompraSelecionada] = useState(null);
    const [exportando, setExportando] = useState(false);

    const totalValido = totalRegistros > 0 ? totalRegistros : (compras?.length || 1);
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

    function abrirItens(compra) {
        setCompraSelecionada(compra);
        setMostrarItens(true);
    }

    function buscarComFiltro() {
        props.setPaginaAtual(1);
        dispatch(buscarCompras({
            ...props.filtros,
            limit: props.itensPorPagina,
            offset: 0
        }));
    }

    function mudarPagina(numero) {
        props.setPaginaAtual(numero);
        dispatch(buscarCompras({
            ...props.filtros,
            limit: props.itensPorPagina,
            offset: props.itensPorPagina * (numero - 1)
        }));
    }

    const mudarQtdItens = (quantidade) => {
        props.setItensPorPagina(Number(quantidade));
        props.setPaginaAtual(1);
    };

    const acionarDownload = async (formato) => {
        if (exportando) return;
        const toastId = `exportar-compras-${formato}`;

        try {
            setExportando(true);
            toast.info(
                <div className="d-flex align-items-center">
                    <Spinner animation="border" size="sm" className="me-2" />
                    <span>Gerando relatório de compras em {formato === "pdf" ? "PDF" : "Excel"}...</span>
                </div>,
                { toastId, autoClose: false }
            );

            const { limit, offset, ...filtrosRelatorio } = props.filtros || {};

            const resultado = await dispatch(
                exportarCompras({
                    ...filtrosRelatorio,
                    formato
                })
            ).unwrap();

            toast.dismiss(toastId);
            if (resultado?.status === false) {
                toast.error(resultado.mensagem || "Erro ao gerar o relatório de compras.");
            } else {
                toast.success(resultado?.mensagem || "Download concluído!", { autoClose: 2500 });
            }
        } catch (erro) {
            toast.dismiss(toastId);
            toast.error(erro?.mensagem || erro?.message || "Erro ao exportar o relatório de compras.");
        } finally {
            setExportando(false);
        }
    };

    const exportarExcel = () => acionarDownload("excel");
    const exportarPDF = () => acionarDownload("pdf");

    useEffect(() => {
        dispatch(buscarCompras({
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
                    <span>Sincronizando relatório de compras...</span>
                </div>,
                { toastId: "processando-rel-compras", autoClose: false, theme: "colored" }
            );
        } else if (estado === ESTADO.ERRO) {
            toast.dismiss("processando-rel-compras");
            toast.error(`Ops! ${mensagem}`, { toastId: "erro-rel-compras", theme: "dark" });
        } else if (estado === ESTADO.OCIOSO) {
            toast.dismiss("processando-rel-compras");
            if (!sucessoExibido.current) {
                toast.success("Relatório de compras carregado!", { toastId: "sucesso-carga-rel-compras", autoClose: 2000 });
                sucessoExibido.current = true;
            }
        }
    }, [estado, mensagem]);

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

    const renderBadgeStatus = (status) => {
        switch (status?.toUpperCase()) {
            case 'CONCLUIDA':
            case 'CONCLUÍDA':
            case 'PAGO':
            case 'RECEBIDA':
                return <Badge bg="success">{status.toUpperCase()}</Badge>;
            case 'CANCELADA':
            case 'CANCELADO':
                return <Badge bg="danger">{status.toUpperCase()}</Badge>;
            default:
                return <Badge bg="warning" text="dark">{status ? status.toUpperCase() : "PENDENTE"}</Badge>;
        }
    };

    const metricasGraficos = useMemo(() => {
        const comprasPorDia = {};
        const valorPorFornecedor = {};
        const valorPorStatus = {};
        const qtdPorProduto = {};

        for (const compra of compras) {
            const valor = Number(compra.valor_total) || 0;
            const dataRef = compra.data_compra || compra.criado_em;
            const dataFormatada = dataRef ? formatarDataBr(dataRef) : "Sem data";
            const nomeFornecedor =
                compra.fornecedor?.nome_fantasia ||
                compra.fornecedor?.razao_social ||
                compra.fornecedor?.nome ||
                `Fornecedor #${compra.fornecedor?.id || "?"}`;
            const status = (compra.status || "PENDENTE").toUpperCase();

            // 1. Gastos por data da compra
            comprasPorDia[dataFormatada] = (comprasPorDia[dataFormatada] || 0) + valor;

            // 2. Valor comprado por fornecedor
            valorPorFornecedor[nomeFornecedor] = (valorPorFornecedor[nomeFornecedor] || 0) + valor;

            // 3. Valor total por status da compra
            valorPorStatus[status] = (valorPorStatus[status] || 0) + valor;

            // 4. Quantidade comprada por produto (a partir de compra.itens)
            if (Array.isArray(compra.itens)) {
                for (const item of compra.itens) {
                    const nomeProduto = item.produto?.descricao || `Produto #${item.produto?.id || "?"}`;
                    const qtd = Number(item.quantidade) || 0;
                    qtdPorProduto[nomeProduto] = (qtdPorProduto[nomeProduto] || 0) + qtd;
                }
            }
        }

        const dadosComprasDia = {
            labels: Object.keys(comprasPorDia),
            datasets: [
                {
                    label: "Total Comprado (R$)",
                    data: Object.values(comprasPorDia),
                    backgroundColor: "rgba(13, 110, 253, 0.7)",
                    borderColor: "rgba(13, 110, 253, 1)",
                    borderWidth: 1,
                },
            ],
        };

        const topFornecedores = Object.entries(valorPorFornecedor)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const dadosFornecedores = {
            labels: topFornecedores.map(([nome]) => nome),
            datasets: [
                {
                    label: "Valor (R$)",
                    data: topFornecedores.map(([, total]) => total),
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

        const topProdutos = Object.entries(qtdPorProduto)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const dadosTopProdutos = {
            labels: topProdutos.map(([nome]) => nome),
            datasets: [
                {
                    label: "Unidades compradas",
                    data: topProdutos.map(([, qtd]) => qtd),
                    backgroundColor: "rgba(25, 135, 84, 0.75)",
                    borderColor: "rgba(25, 135, 84, 1)",
                    borderWidth: 1,
                },
            ],
        };

        const dadosStatus = {
            labels: Object.keys(valorPorStatus),
            datasets: [
                {
                    label: "Total por Status (R$)",
                    data: Object.values(valorPorStatus),
                    backgroundColor: ["#198754", "#ffc107", "#dc3545", "#0dcaf0"],
                },
            ],
        };

        return {
            dadosComprasDia,
            dadosFornecedores,
            dadosTopProdutos,
            dadosStatus,
        };
    }, [compras]);

    return (
        <Container className="mt-4 p-4 shadow-sm bg-white rounded border" style={{ opacity: estado === ESTADO.PENDENTE ? 0.5 : 1 }}>

            {/* CABEÇALHO COM BOTÕES DE DOWNLOAD E ALTERNÂNCIA */}
            <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3 flex-wrap gap-3">
                <div>
                    <h2 className="text-primary mb-0"><i className="bi bi-file-earmark-bar-graph me-2"></i> Relatório de Compras</h2>
                    <small className="text-muted">Acompanhamento analítico, gráficos e exportação de compras</small>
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
                            <FloatingLabel label="Nº da Compra">
                                <Form.Control
                                    name="id"
                                    type="number"
                                    placeholder="ID"
                                    value={props.filtros.id || ''}
                                    onChange={manipulaMudanca}
                                />
                            </FloatingLabel>
                        </Col>

                        <Col md={3}>
                            <FloatingLabel label="Fornecedor">
                                <Form.Control
                                    name="fornecedor.nome_fantasia"
                                    placeholder="Nome do fornecedor"
                                    value={props.filtros.fornecedor?.nome_fantasia || ''}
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
                                    <option value="PENDENTE">Pendente</option>
                                    <option value="CONCLUIDA">Concluída</option>
                                    <option value="CANCELADA">Cancelada</option>
                                </Form.Select>
                            </FloatingLabel>
                        </Col>

                        <Col md={2}>
                            <FloatingLabel label="Data Início">
                                <Form.Control
                                    name="dataInicio"
                                    type="date"
                                    value={props.filtros.dataInicio || ''}
                                    onChange={manipulaMudanca}
                                />
                            </FloatingLabel>
                        </Col>

                        <Col md={2}>
                            <FloatingLabel label="Data Fim">
                                <Form.Control
                                    name="dataFim"
                                    type="date"
                                    value={props.filtros.dataFim || ''}
                                    onChange={manipulaMudanca}
                                />
                            </FloatingLabel>
                        </Col>

                        <Col md={1} className="d-flex align-items-center">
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
                                <th>Data da Compra</th>
                                <th className="text-start">Fornecedor</th>
                                <th>Status</th>
                                <th>Valor Total</th>
                                <th>Itens</th>
                            </tr>
                        </thead>
                        <tbody>
                            {compras.length > 0 ? (
                                compras.map((compra) => (
                                    <tr key={compra.id} className="align-middle text-center" style={{ height: '70px' }}>
                                        <td className="px-4 fw-bold text-primary">#{compra.id}</td>
                                        <td>
                                            <div className="d-flex align-items-center justify-content-center gap-2">
                                                <i className="bi bi-calendar3 text-muted"></i>
                                                {formatarDataBr(compra.data_compra || compra.criado_em)}
                                            </div>
                                        </td>
                                        <td className="text-start">
                                            <div className="fw-bold text-dark">
                                                {compra.fornecedor?.nome_fantasia || compra.fornecedor?.razao_social || 'N/D'}
                                            </div>
                                            <small className="text-muted">
                                                <i className="bi bi-person-vcard me-1"></i>
                                                {compra.fornecedor?.cnpj || 'S/ CNPJ'}
                                            </small>
                                        </td>
                                        <td>{renderBadgeStatus(compra.status)}</td>
                                        <td>
                                            <Badge bg="success" className="p-2 fs-6" style={{ minWidth: '120px' }}>
                                                R$ {parseFloat(compra.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                            </Badge>
                                        </td>
                                        <td>
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                className="rounded-pill px-3"
                                                onClick={() => abrirItens(compra)}
                                            >
                                                <i className="bi bi-box-seam me-1"></i> {compra.itens?.length || 0} Itens
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="text-center py-4 text-muted">
                                        Nenhum registro encontrado para este relatório.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </Table>

                    {/* RODAPÉ E PAGINAÇÃO */}
                    <div className="d-flex justify-content-between align-items-center p-3 bg-light border-top flex-wrap gap-2">
                        <div className="text-muted small">
                            Exibindo <strong>{compras.length}</strong> de <strong>{totalRegistros}</strong> registros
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
                            <span className="small text-muted">Por página:</span>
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
                                    data={metricasGraficos.dadosComprasDia}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            title: { display: true, text: "Compras por Data (R$)" },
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
                                    data={metricasGraficos.dadosFornecedores}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            legend: { position: "right" },
                                            title: { display: true, text: "Top 5 Fornecedores por Valor (R$)" },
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
                                    data={metricasGraficos.dadosTopProdutos}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        indexAxis: "y",
                                        plugins: {
                                            title: { display: true, text: "Top 5 Produtos Comprados (Quantidade)" },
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
                                            title: { display: true, text: "Valor por Status da Compra" },
                                        },
                                    }}
                                />
                            </div>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* MODAL PARA VISUALIZAR ITENS DA COMPRA */}
            <Modal show={mostrarItens} onHide={() => setMostrarItens(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title><i className="bi bi-list-check me-2"></i> Itens da Compra #{compraSelecionada?.id}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Table striped bordered hover responsive>
                        <thead className="table-light">
                            <tr>
                                <th>Produto</th>
                                <th>Marca</th>
                                <th className="text-center">Qtd</th>
                                <th className="text-end">Preço Unitário</th>
                                <th className="text-end">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {compraSelecionada?.itens?.map((item, index) => {
                                const preco = parseFloat(item.valor_unitario || item.produto?.preco_custo || 0);
                                const qtd = parseFloat(item.quantidade || 0);
                                return (
                                    <tr key={index}>
                                        <td>{item.produto?.descricao}</td>
                                        <td>{item.produto?.descricao_marca}</td>
                                        <td className="text-center">{qtd}</td>
                                        <td className="text-end">R$ {preco.toFixed(2)}</td>
                                        <td className="text-end fw-bold">R$ {(qtd * preco).toFixed(2)}</td>
                                    </tr>
                                );
                            })}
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