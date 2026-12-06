import { Container } from "react-bootstrap";
import { useState } from "react";
import Pagina from "../templates/Pagina";
import TabelaRelatorioSaldos from "./tabelas/TabelaRelatorioSaldos";

export default function TelaRelatorioSaldo(props) {
    const [itensPorPagina, setItensPorPagina] = useState(5);
    const [paginaAtual, setPaginaAtual] = useState(1);
    
    const [filtros, setFiltros] = useState({
        nome: "",
        status: "",
        ativo: "true",
        data_vencimento: "",
        consulta: ""
    }); 
    
    return(
        <div style={{ backgroundColor: '#f0f2f5', minHeight: '100vh', padding: '20px' }}>
            <Container>
                <Pagina>
                    {
                        <TabelaRelatorioSaldos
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