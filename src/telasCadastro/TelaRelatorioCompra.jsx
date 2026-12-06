import { Container } from "react-bootstrap";
import { useState } from "react";
import Pagina from "../templates/Pagina";
import TabelaRelatorioCompras from "./tabelas/TabelaRelatorioCompras";

export default function TelaRelatorioCompra(props) {
    const [itensPorPagina, setItensPorPagina] = useState(5);
    const [paginaAtual, setPaginaAtual] = useState(1);
    
    const [filtros, setFiltros] = useState({
        id: '',
        fornecedor: {
            nome_fantasia: ''
        },
        produto: '',
        data_compra_inicio: '',
        data_compra_fim: '',
        ativo: "true"
    }); 
    
    return(
        <div style={{ backgroundColor: '#f0f2f5', minHeight: '100vh', padding: '20px' }}>
            <Container>
                <Pagina>
                    {
                        <TabelaRelatorioCompras
                            itensPorPagina={itensPorPagina}
                            setItensPorPagina={setItensPorPagina}
                            paginaAtual={paginaAtual}
                            setPaginaAtual={setPaginaAtual}
                            filtros={filtros}
                            setFiltros={setFiltros}
                        />
                    }
                </Pagina>
            </Container>
        </div>
    )
}