const { profitChartData, totalVentasMes, totalVentasMesAnterior, totalComprasMes, totalComprasMesAnterior, totalProfitMes, totalProfitMesAnterior } = useMemo(() => {
    const monthNames = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
    const argToday = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
    const currentMonthStr = argToday.slice(0, 7);
    const prevMonthStr = new Date(new Date(argToday).setMonth(new Date(argToday).getMonth() - 1)).slice(0, 7);

    const months = Array(12).fill(0).map((_, i) => ({
      name: monthNames[i],
      monthProfit: 0,
      ...Object.fromEntries(
        Array.from({ length: 31 }, (_, d) => [`d${d+1}`, 0])
      ),
      ...Object.fromEntries(
        Array.from({ length: 31 }, (_, d) => [`d${d+1}_real`, 0])
      )
    }));

    let vAcc = 0, vPrevAcc = 0, pAcc = 0, pPrevAcc = 0, cAcc = 0, cPrevAcc = 0;

    // Helper to determine if an item belongs to inventory
    const isInventoryItem = (it: any) => {
      const desc = String(it.descripcion || '').toUpperCase();
      return (
        it.articleId && it.articleId !== 'null' && it.articleId !== '' && Number(it.articleId) > 0 &&
        !desc.includes('SALDO') && !desc.includes('ANTERIOR') && !desc.includes('S.A.') && !desc.includes('S/A')
      );
    };

    // Process budgets (ventas/presupuestos)
    budgets.forEach(b => {
      if (b.estado === 'Anulado' || b.estado === 'Saldo Pasado' || !b.fecha) return;

      const parts = b.fecha.split('-');
      const mIdx = parseInt(parts[1], 10) - 1;
      const dNum = parseInt(parts[2], 10);

      if (mIdx >= 0 && mIdx < 12) {
        const discountFactor = 1 - (Number(b.descuento_global || 0) / 100);
        const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
        let dailyProfit = 0;
        let dailyTotal = 0;

        items.forEach((it: any) => {
          if (!isInventoryItem(it)) return;

          const art = articles.find((a: any) => String(a.id) === String(it.articleId));
          const unitPrice = Number(it.precio_venta) || 0;
          const cost = Number(art?.costo) || 0;
          const quantity = Number(it.cantidad) || 0;
          const subtotal = quantity * unitPrice * discountFactor;
          dailyTotal += subtotal;

          // Profit = (sale - cost) * quantity
          dailyProfit += (unitPrice - cost) * quantity;
        });

        months[mIdx][`d${dNum}_real`] += dailyProfit;
        months[mIdx].monthProfit += dailyProfit;

        // Accumulate for current / previous month checks
        if (b.fecha.startsWith(currentMonthStr)) {
          vAcc += dailyTotal;
          pAcc += dailyProfit;
        } else if (b.fecha.startsWith(prevMonthStr)) {
          vPrevAcc += dailyTotal;
          pPrevAcc += dailyProfit;
        }
      }
    });

    // Process orders (pedidos)
    orders.forEach(o => {
      if (o.estado === 'Anulado' || o.estado === 'Saldo Pasado' || !o.fecha) return;
      const items = Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []);
      let orderRealTotal = 0;

      items.forEach((it: any) => {
        const desc = String(it.descripcion || '').toUpperCase();
        if (desc.includes('SALDO') || desc.includes('ANTERIOR') || desc.includes('S.A.') || desc.includes('S/A')) return;
        orderRealTotal += Number(it.total_costo || it.totalLinea || 0);
      });

      if (o.fecha.startsWith(currentMonthStr)) cAcc += orderRealTotal;
      else if (o.fecha.startsWith(prevMonthStr)) cPrevAcc += orderRealTotal;
    });

    return {
      profitChartData: months,
      totalVentasMes: vAcc,
      totalVentasMesAnterior: vPrevAcc,
      totalComprasMes: cAcc,
      totalComprasMesAnterior: cPrevAcc,
      totalProfitMes: pAcc,
      totalProfitMesAnterior: pPrevAcc
    };
  }, [budgets, articles, orders, currentMonthStr, prevMonthStr]);