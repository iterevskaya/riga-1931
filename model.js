/* Each cell is [row player's payoff, column player's payoff].
   Action 0 means wait / share, action 1 means publish now / go solo. */
const Game = (() => {
  const press = (fine=0) => [
    [[3,3], [0,5-fine]],
    [[5-fine,0], [1-fine,1-fine]]
  ];
  const fair = [[[6,6],[1,4]],[[4,1],[3,3]]];
  function pay(board, who, own, other) {
    return who === 0 ? board[own][other][0] : board[other][own][1];
  }
  function best(board, who, other) {
    const values=[0,1].map(a=>pay(board,who,a,other));
    return [0,1].filter(a=>values[a]===Math.max(...values));
  }
  function strict(board, who) {
    const a=best(board,who,0), b=best(board,who,1);
    return a.length===1 && b.length===1 && a[0]===b[0] ? a[0] : null;
  }
  function equilibrium(board,i,j) {
    return best(board,0,j).includes(i) && best(board,1,i).includes(j);
  }
  function minFine(){
    return [0,1,2,3,4].find(n=>[0,1].every(w=>strict(press(n),w)===0));
  }
  // The opponent commits from the published payoffs alone, before any input.
  const sealed = strict(press(),1);
  return {press, fair, pay, best, strict, equilibrium, minFine, sealed};
})();
