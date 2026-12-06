import { Container } from "react-bootstrap";
import { useState } from "react";
import Pagina from "../templates/Pagina";
import TabelaRelatorioLocacoes from "./tabelas/TabelaRelatorioLocacoes";

export default function TelaRelatorioLocacao(props) {
    const [itensPorPagina, setItensPorPagina] = useState(5);
    const [paginaAtual, setPaginaAtual] = useState(1);
    
    const [filtros, setFiltros] = useState({
        id: '',
        cliente: {
            nome: ''
        },
        status: "",
        ativo: true
    }); 
    
    return(
        <div style={{ backgroundColor: '#f0f2f5', minHeight: '100vh', padding: '20px' }}>
            <Container>
                <Pagina>
                    {
                        <TabelaRelatorioLocacoes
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