-- ---------------------------------------------------------------------
-- RF25 — o total da venda já é gravado LÍQUIDO do desconto.
--
-- `venda.repository.registrar` calcula `total - desconto` e grava esse
-- valor em `venda.valor_total`; `venda.desconto` fica apenas como
-- histórico do abatimento. O gatilho antigo subtraía o desconto outra vez
-- ao validar os pagamentos, exigindo que o cliente pagasse menos que o
-- total da venda (e rejeitando vendas com desconto legítimas).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validar_pagamentos()
RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_total_venda  numeric(12,2);
  v_total_pago   numeric(12,2);
BEGIN
  SELECT valor_total INTO v_total_venda
    FROM venda WHERE id = NEW.venda_id FOR UPDATE;

  SELECT COALESCE(sum(valor), 0) INTO v_total_pago
    FROM pagamento WHERE venda_id = NEW.venda_id;

  -- Tolerância de 1 centavo para arredondamento monetário.
  IF abs(v_total_pago - v_total_venda) > 0.01 THEN
    RAISE EXCEPTION 'Pagamentos (% ) não cobrem o total da venda (%)', v_total_pago, v_total_venda
      USING ERRCODE = 'check_violation',
            HINT = 'RF25: a soma das formas de pagamento deve igualar o total da venda.';
  END IF;

  RETURN NEW;
END;
$$;
