/* site-secrets.js
   Drop-in hidden site easter eggs and friend glossary for tylermak-hi.com and standalone games.
   - Persists unlocked friends in localStorage ("tm_secrets_v1").
   - Summons creatures via window.FRIEND.call(name) when friends.js is on the page,
     or via a bright built-in pixel sprite layer using window.FRIEND_SHEET
     (so it works on underground.html, Deepest Point, Pond, and future Modle).
   - Default view: bottom-left glossary pill showing n / 8. Unfound friends appear as
     black silhouettes named "???"; found friends show in full color and can be clicked
     to summon on command.
   - Public API:
       SiteSecrets.unlock(name, opts)
       SiteSecrets.hit(counterKey, target, name, opts)
       SiteSecrets.resetCounter(counterKey)
       SiteSecrets.has(name)
       SiteSecrets.list()
       SiteSecrets.reset()
   - Force switches (for testing):
       ?secret=<crab|orca|mercat|shark|puffer|turtle|hamster|megalodon>
       ?secrets=all
       ?secrets=reset
       ?secret_style=<minimal|toast|badge>  (default: badge)
*/
(() => {
  'use strict';

  const STORE_KEY = 'tm_secrets_v1';
  const ALL = [
    { id: 'crab', label: 'Crab', page: 'index' },
    { id: 'orca', label: 'Orca', page: 'index' },
    { id: 'mercat', label: 'Mercat', page: 'index' },
    { id: 'shark', label: 'Shark', page: 'index' },
    { id: 'puffer', label: 'Puffer', page: 'index' },
    { id: 'turtle', label: 'Turtle', page: 'index' },
    { id: 'hamster', label: 'Hamster', page: 'about' },
    { id: 'megalodon', label: 'Megalodon', page: 'underground' },
    { id: 'whaleshark', label: 'Whale Shark', page: 'index' }
  ];
  const BY_ID = Object.fromEntries(ALL.map((s) => [s.id, s]));
  const VISITS_KEY = 'tm_visits_v1';
  const UNDERGROUND_KEY = 'tm_underground_v1';
  const EGGS = [
    { id: 'shrimp', label: 'Golden Shrimp' },
    { id: 'captain', label: 'Captain' },
    { id: 'dolphin', label: 'Golden Dolphin' },
    { id: 'mantis', label: 'Mantis Shrimp' }
  ];
  const EGG_BY_ID = Object.fromEntries(EGGS.map((e) => [e.id, e]));
  const EGG_SHEET = {
    sheet: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAdAAAACGCAYAAABt/dteAAAovElEQVR42u19e3gU5dn+/c7sMYdNCBDCOUAIh2pAKkKVKqWWaj1UqVXrRxVb7K8HS+2n9bIWkXrAXlZbS23tV2zFfpYi/TxrpR6otRWDKCDaQCGBcAo0hBx2s9njzPv7YzPLZrO72cPMzuzsc18XF9nTzHvP8zz3/bzvzM4yEAhFio1LXVz5+9qn3Cxf+4pHOvvmbaub2ZjVdRQ1AsE4YHoJgpHEiVDcMVHGqse40jFx3ra6GaO/MwXHf9WSi4lSnRAIBjFQNbp6rbtqmmEU9qwvn8dETxNNZ/9aHQu+b3nj0/dsmpdpndCMmEDQwECHEgS+b3kjq398vlpdNc0wzDnry/WYxB+LhgYHdu/2pzweqcaUD8PId57yfcsbUXfHPDT/ZBurf3x+uvvPZ+0SCEWLjUtdPFbI+L7ljVxu5nzf8sZoIeo0Fr2PRUJR0njfmfDPR2z0OCaxxyLRvhM9x9tWN3N+kmc6nvh9NT1YzYeKRb7zVKnFTPefz9olEEwxA1Wjq1dmoGrO7HKZYcTOiM08E85k/9nOMNSe9em1OrBxqYsPWjlRMT/ij1P8vhLtX+86IRAIORqoEQRBzbHELmFh6gPzzG4YmZpoIRqGGsdEr3wdysT1qhMCgaChgRpBELIdixYzUJphFEZ+JNq3XsemGE2cQCCkKMrYwjTS+cd8jiXZOS+tx5DNuT7KD33Plccfj3yPw0gxIRAKAYJWG04189ED8TOMfO5Xj30r+43dd/xMQ+94TKkdF308pXYctq+cqfp40rmA6tqn3KyhwZHxtuMvwNFiRUGPXI2dDet98R2BUJQGarQuVu9x6NlQ6GXi6UAL04w9vg0NDly+rBaXL6tF04PVPP6f8r6hlr0TmmfdHfPSNVEtjdzMdUsgGBkWNQosmeBc+5SbRUTKnZdC13McmYxXr/NK8efX4mcbWhnj3PuaEm577n1NLLBpDlf7+CrngRsaHKidUwMAcE4/HzOmA769bw94f9ODiJpnJqbB6h+fz/chrSvKlTEpY2lqODFoPzNvb2fZGLnZ64VAMJ2BGkUQSJiMaeTbV87kDQ0O2PrjEmhwDIqL/eodbPvKmQPiksxoM80F5/TzAWwa8LpinM7p52PPhk0DDLZ2DvDi+taMcyOVeebLyAu1XgiEojJQowiCmYVJje/I6mXksXEpdXVAqqqBr/UonNPPh+3cyQniUs137z4a/WxL69Gcx6Acf9/et2OuRD6B2jk1aN1xIvJwxybM+5kLgAvr0B59XRl7rrd/1MPIC61eCISiMVCjCILZhen0OTVkbaJ6zDCMEBdlDK074swS6DfS+MeupK+rkSNk5AQCGaihBMHswpTJOTWjzTD0jsuU2nGYUtt/8U1n5LHXfbpB8Lpj3wtsWa48Gtf/XGQMU2rVWUYmIycQyEANIwjFIkyZmCfN/CJQzrcqcYi/kUQ62L3bn5NxJkLssRjI+TTWXdie9D1mmpETCEU9A9VbEEiYjD/D0CMusRcrNeAEdu/2D9rnxi0HcO2iyUm3oZZxxq4E5GLkapuVUeqWQCgqAzWKIJAwGdPIjRiXZGPYuOVAhGeMkao54xx47jmxkW8/EMTcybak29Di3LyR6oVAKBoDNYogkDAZ08iNEpeW1qModTmAmCt4W1r9Cfc/d7INsVf6anluL1lubD8QjI5Fi30bqV4IhKKegRpBEEiYCnvml4/8UM7txmPuZFvC/W8/EMTDW/2a3JUpUTOTyMjj42k2IycQyEANJAgkTMacYegdl/j7+cYfi4e3+tmt50Zu4qAY58alLr5xso3H3t4wV0Su+sUAI1euAp5Sm3gJeeOWA1EjP33XpiZTGjmBYFYIqTr7REjV2aspSkYbRyphih9XvDBpdUPuZPdN3X4gOGhcah8TI8UlUSORLB6JmpKNS1286cHqrGMUfz41kZHHGufc+5rYtYsmR41z7n1NTK1zskaKC4FQlAYaX0ypBEEpwLmTbQN+01CNgjTKOMjIjRuXWN4NDQ4oN49vaHAMuOevMqb4G+s3NDhwzU+uj17RrJWRp7oSWJmFbl85kwc2zeHZ3mDfSHEhEIoBlmxMI93OXhG1XM+56T0OoywVKvs2yjk/o+SHsh3lO7EDv9aTGopxtu44kduV0TFfl1HiY5tTg+COE9i+ciaPn2HGPo5+HefLVwMtbwO7W00TFwKhKA009pyJIgjKVyY2LsWgG5HH/5J9Q4MDM667ul/MshcEo4zDzEaezT149Y6LMuaHt/rZxsk2Hv16zo5NAy6wSjSW2DEAiN5oIle0tB5FQ4MDUtVpI3/xxda0PveJhbXAsaPY8+z7mHtfOzNDvRAIRT0DNUJnb5RxmNXIr1l19bZc7sGrR1yS3Tc4dt/K8QY2ReMT+ws0yrhbd5zIyjx52+pmNmZ1XWzzYhQjN1LdEghFaaBGEQQSJm2NPNt78OoZl/gxJ/uxcOV2hg0NDjQ96OC1c2oG3GBfuZ1hpl8F4m2rmzH6O1N4GwaYqB5GbvR6IRDMDCHdGU9sEc647uroRRrxwqW2IOg1Dt62ujlemJQxtO44gT0bNg0Q4GTnF7U28og4Iycjz/Un1PTIj0RjjjUGJU7xplY7pyY6XuWio0yX1NmY1XU4/quWePNMtkw+0Mir+eXLatH0YDWP/KRcxMiTndsutLgQCMUElmpZKn7ZL77QYkU5kVipfSFCvsahzDDiRTKRSSrCpJhj/Ayj6cFqHi9MatzeMHYGmg7P2O+QKmPJeOk0jfy4ZtXV23yH35unR36kilMis429+lTtworP1Vjuly+rHTQDVl7LdiyJYmOUuiUQTG+gyUxDL0HQW5iSmYURhEkPI08nP5TzqWj+ybY9z784T+v8SBWjVMcqX8aQLyNPFRuj1C2BULQzUCN19jTD0M/I08mPa1Zdve3pezbN0zouQxm60aC1kafb8OlZtwSCqQ3USIJAM4zCnmEYJT8IxqkXAoEMNE+gGQbNMAgEAoFAIBAIBAKhuMFPPMjdb13IiWfx8Gw650Ku/KMKIBBIhxQwNYl69r4G18I3TL882HvtspQBLdu4npmRZzyvWEOZ+V7hxr0Y4pmoPoeKr1l4JmqICj1vi1lvjaRDTEuiZhSixTNr+CNlZ6T9/kIt0EQ8J0weV7TxLOQGIZUQJZtVU0NEPEmH8migxWQsZ4yrRO2587Fi9XrTdn/JeMYLbqEbSzHFM1F9mqExKMaGqNj11mw6hMUza/h/L57O165eZtrzRGtXL+MKz9jniCfxpPoknsSz+OpTUIuo8rfSJZgtsGtXL+O9u3dh4fQajChzYM2S2dyMfImn+fK3GOqTeJLe6gGmFtFY3PnsLhb7uhmWxs6ZUJUwYO8d7mTxx6OQ+RJPc/EslvoknqS3BUs00b9UXVMhd3zxSwrpfo54Ek+qT+JJPM1VnyxXoor7Kyd7f/baXpbJ54wGZalAQVnDbMR3fOnA6F0h8TQXz2KpT+JJemuk+mQkREMvG2QLoy43EE9z8aSGiHiS3upTn4yEaDA2b93Fp9fV4sVf34LLv/1I2p+rriyL/l1isxi+syWe5uBJDRHxJL3Vpz5ZsRDNhmc2SJerEZKYeJqTJzVExJP0Nj/1mdXXWDIJJgC0d/dG/+4LhlN2V0Y5+f3ir2/RdPtGuRw7W57pxpR45h/FUJ/Ek/TWCPUp5ItoIRnLvtceyThps0levfnmwrOQ4losPKnxo8av2PRWb75CvogWkrHUL75F8314/CEe++/GO9blvStcsXo929vcmvXn04kp8cwfT2r8qPErxHgWcn1mdQ40W6SzXu3xhwaRKXdYo8HV+jzT2tXLeP3iW3Bu8Last1E+fTEAwFf134N4JuKnB19l25u37uJacCWe+c/fYqjPfHE1As9i0dtCrk9LJkQBoKrpqqxJOmNIphPI+Ne0Dmw0mItv4Z0z/y/r7VhiEncolO2/Eb1TnxiyK1STb/z28sGVeGrHs1jqM37bWnA1Es9CiSfffcMe1vDkjGKsT5YJUS07oviAJiKqBDRZAAql85uxcEWUa9MvOzHzu1XR1/a8tTavV5JpyZV4DuTJd73Mm9Zuxid+/6iqAlws9Rm7Pa24GolnIcST775hD6bfOh17H96bjYkWug4ZaglXT8HNR3ECwIjx84dcUug40pgRl2XzJ/O1P5mc1o/rEk/9ePLHV/GmrZ1RA1WDJzV+5muICi2e2cxAzaJDJLgqJ2465x34rpcjXN9/b+ALZ58T6WpmX8rS5QcATW3dg74sbYQCJZ4DeQ5loNnwNHJ9xhsMNUTU4JpNh8hY8syTP74qrSu+2PJ7WDr8AGTFkXjqwzOR6BYCz2zqM5nBUENEemsWHbLAIOCPr+KDAqmg/3n++CqeD8EFgGwvq97b//9F585W/dysmvyIpzl5GqU+tWwUckFagpsmT7b8HsYfX8X/hZu50XiS3uanPi3FLETuty5M3J3EXE4dvxyRya8gpMLY217Esa6dwO/uTvlcsjFmskyiJ89cx1goPNONp6duK8bXAe7rB44102UvaoiIJ+mt/jpkKUZj4W994Y4XXmt64NG1HUOOZ82S2Tz2Fw3UxNhhZ+HYQ5cPeu7mRad/jSHRGDMZz/N31nI9eZ53+2sAgHceXDzouUsX+lXhWUzxLKZGgXiap5E3qw5Zik2I+FtfuAO1ZzzwxRULcUXN7UzppobquNY3HsiZq7Ie37S1cxA/AFg83Q0A2NeWfBuZjIO33s7hGKErz9iEVVBf364az2KKpxGEKB+NQrE0REXD08Q6xOKFCI4RYGkSjd1BLh1RLNGZ51YNev3Gx59KexzpdnxK5/T8nbV80eI6GB3l0xeD1dye8UyFeJqHpyJEZq7PYtEh0ltz1CcrRiGKxzkTqvjMMZWRrmSMy5A8n3//cM7nVIhnYfOkhoh4kt4aqz4ZCe7ppTGjJrAaSUs8zceTGiLiSXqrb32yYiGabgJXuxyG4tju9qt+GTzxNA9PaoiIJ+mtfvXJioVoLh3gzOnd+ObGyPMrZif+rFrv0aLbI57m50kNEfEkvc1/fTISouRcFWxud2Hf70eg/msduKjanfBzm9tdOL5lMUYvei3le4bajoJs7+pBPIuPJzVExJP0Vp/6ZCREQ3eA7/dVR/8+u6Q94WfUeo9W3R7xNDdPaoiIJ+lt/uuTkRBl1gVqDS27PeJpbp7UEBFP0tv81icjIUq/A9Qa+ej2iGfx8KSGiHiS3mpbnzndTH5fm9u0QtS/P67DPkE8iacaMHN9Ek/SWyPUZ1YbOGdCVdEIUb646i22xJNyttC4Ek/KXb05smIhmgyb+7qbLyqprIt9rPy9fu9e5UcNsHHO/EvjP6f1++LfQxg6lgAQG89k79ErvqnGplXuHrjiC5fEfu6evQda1Hrfe4c7Wfx+85m31PiZi2ehgZGxANfuaHw5fpvX7mh8OZ19qf2+fJmM3jFM9j41DCZRPLWOW77iG8/NzLlbTA1RsTXyxaBD0cKJfy7R81q/j6BeDFM9TzEkFEoOm02XzKy3pEMEAoFAIBAIBAKBQCAQCAQCgUDIM+iKKwKBkBc03jmeC2JEcs6593BO2sO9z3FWeiUzCx9CYULQOsHeu2sCf++uCZwONYGQHOu6+Z6MDKR5xT8KkU+plaGy3ILtd03MSRPybZ5a8+He53TXSNJrgxmoqglmAMGgBCNohZsq2Yz459p/+0Xe8bsreMfvruCDaqH2WwsyqYl8C3QiPvPXHGFWUUAoIKHcKWSkCXrXv9p89G4INNdrAzQEBW+g8QmWk3lmKBhGTzAjwGwNgRZ8tMq5dGecpVaGzlO7sf2uiVzJOVa39tNofeyfrG7tp40i0OnykSADAGSZY2pDBQ6t/wQ3Yv1ryceoMGNDUPAz0NgEyzYg2QiGURIsWdEbpUMzW8epJh8thTvRjCYe1d94YUC+xQq03rWQDZ/9j9VxxhhKKiworbTgZGsvhg9z4NiGBm60+teSj5FhpoYgH9C0S9j/WB2XusKwl4kQBIaKUSXo8UqYuOxfBdud7Ll/IpdlgDGGMdNcKfkoAmwE80+GffdP4iFZhigK8PhkzL33UEF3jmrz4c0r/qFn7GLzzWoXMLp+GHq8IYy9bndBxOnQ7+v5GIsFxz1BOMpE2JwiBAEQrA70dXlhdYiwOu1wCDLECYtijzy8h98BDwfBpRBsVgtO+a0Ye80HrFD4dMiVA/jUfPFtw8aMN6/4R/Prf1kQq9dBn1xw+VbwBpoqwY7v6y7ogMQ3BOkkmN4CrGZDYLYGp9DyzVkmFoRAH3t6Dh/jknCizQebQ4DVfnqhS7A5IdgckIO+yG9vMECwOuGsPw/gHGARCv6D7wNMABMECFY7wt4eSH09kKUQXGVWHOsIY9zS/MQ1Gz6CzQnez4cB4FyG5PMYsiGYcP5F/1Qa/Z4dbywwQ0NQUAaaboL1dRZeQMzacWbbEBAfjWcCW67lsFhw5KPGQfmmVKxRBfrYhgZe5rRBtABMsEDyDfz5rRh/7NeGCKfS2jkD5MjbugOi04VQz3+izzOrFaLNibCvF5AlCFYHwrIVlVdu05Rfz3Nn80z5JJJX0ekCBHFQQ1A2/kygzAp0hMEW/K9uDUH57Av/6dn1xoJCbwgKykAzLhiroyAColbH6bxwCzUExGdo09y2nMMlAW0+wCEAdgGe1h2D8y1F+SYT6HzO2DzPnskFmxNyKAAuhQbzVEQhUiFgjKE8ap4x2+nnHv11yCSjFmwOSDJQccUOTXgd29DAK12OjPikK7vMakVZ/XlAf0MAqwOQrWBnPaZZjLJtcIyabwVroEeerOflTgGixYpMCka0Ow0ZEIWPN2yDmgkm+Xt1nxGMvW43M9sSlFn4KILmqpsDCBagP98UA4nPt0zKOp8zNqV+hGgYIn8E/TKkoAwwwNsjAZzD6mAoH2YFE1lCA42aZxK82wx8qo73q0tkPyeOB1D/3RamNh/RYgWXQxnxSd0pDZSJeO7etiZNGoJs9TrThkCPFYKCMtAj66fx4RUWhCUO9F+tlWnBGCkg8XyYoG6CWYeN0bUhEC1WyMxumo7TLB10bHzK6s8DQgGgP99iDSRjQcvzjC2+foJ+joBXRtAvw++Vo2MvrRThGmGNNC/sdIzKJ84BGI8OeCjz/NdR4P4XODZ8hyHokxAKcjAAoaAMlIgYf8O/mZp8AMBzSkqbT6Rh42nJqmKezc1AXR2Hp/UD1RsCzfVa5xWCgjLQw0/U84pSMXJQGSBLHOGQnFHBDL2Wlb+AJOIjiNxUDQEAiA5XwXecZumg4+NzegYSybdTe99PnW9gaQu01jO2RPVzbJ8v4iGMwTFiHKxlpSgfWQJ7iRjJR84Q7tgHLofhqp0TYziAp3VndMVgcHgYhJLhEKtqIVZOQtjTCe/Rgwid3IfSSktEXxiD60vZNzzJ9O3EwUBafFi0gYsRsSR8lLi3HwW+/osPNGkIVNHrDBqCfK4QFJyBtj4+lQ9zWcAEBp8njD63hKBPRjjE0y4YZqCAJOMzfJxN3QTTuSEIh2TYHKxgO04zddDx8SkffxYQkgGvDPhlBL0yDhz8IGW+pSvQWs/YktVPl0eKGp69agysZSUYN3s+RLsd1tIyiDYLBFGAMOaTQOAE8PEz0SB4WnfGFlUkvkERzrHTYBs7C8xZ1X8ATgeMcQndLf+G3HkA3N8Dj7cTU5bvZWrxCYc4PH55SD4cDLLnBPwxfE4HZmCQymvnRAJaMhyoqgUqJ8H30RsJG4KTXZLqfDLRa6PkW0EbaM+v67k8TIC3OwyvO4xQIHJAfRIghXlaBaMkmO+jZ3QPSCo+JRamaYLluyEIhzgqq60F2XGaqYNOFJ9xo2YPELS23vahG9CErp+AX5oztmwEOlX9zP1x4u/ctm27m4tWGyyeTohWKyo+sSASJOk/ADgCh3ZC9veh66N3wcMhOF0WWOwCPIFalIyfAfuwSnCZQxAEcAgIeboRHlYNcAnug/shd7UCfjcqbW4IjlJ0h8KY/F8fslz5SGGO+fcPvkl8PB9LaQnAGCz9fMBYQj6hoIjh530FGDsLEKsAcEhtO5I2BEKoU3U+meh1Og2B1vlWsAb63qoJHGAYXW2Bt1dCKMAg22TM+uHQX0xPlmDyvj/pFpB0+DT+qP8WcGonWJoNQTDEVBU0KcxR5hAKruM0UwedKD6Ta+cMELQDh3amlW+yr2tIgc5kxpaJQOeiB0kXAHpe4b3NjQj2nIL/8A6UlrghCJH4hsI2nPJPRrDPD3dHNz511ztD7qf5tw2cyT6w8hJd+PR+eC/n4WBSPsPGXQKMnwEMqwRkDt/hXSkbAsh+5INPLg1Bpvk24nqTG2jjygl8/Dg7+jwS/D4JwSCDlVnRcO/+nIn7d97M8y0AavDJNsFYhg1B0CulxWf+fYdZugXT+KMJvJA6TqN30MNc2htOsnwDB1IJdF94dEYztnQEWks9OPrWDzjcnRjr8OBU+27YHJEZPxfLUeKz4q2tJyPRKnfhcw9sV014j/1mKs83H9eoeZBDo6INwaiv/lIVPlrGZ6iGIJt8q6q0ZjSjNjossQ+2r57IXU4BHSdCECCgLyCgx22BzaoO17AwKkYAmlBawSAItmhA/Hw0BDYR8AHceypxQHoDkL0hwB8GZBtYnxusvCTh/tTiM2bej9nQCTaYjyyFEzYEtrJq2EZPB+OLBzQEbn9vWnxiBaD9hJSyYE4vQR3qf+bNiEBLvjiBtsE2ZVFWHWcyPhW2TnRu+iTPxHDcsgTvoWC/4XDMWpXMcPTh09WZPD6JBG2o+GSSbwME2tINof97I7JQhnLJilNhJ3r+tTftGdtQ0FoPxi38KQMA959mcJuj/2poyYHKK99lAPDad6fzXr+EJY+qZ56NKydwffhsQ8tDX+FKQ5B0Vp7hncuGlYuaxae7yw21863lN1N5qvopaAN12i3o8kSubpx/XysDgGeXT+ZlgsWwAUkFvfn8h7syagjqvpH6bjkKH7+Pq94Q8OYV//B6Ry3Id4MjhTm0MpyhGpxs+NR9M3mM9Dac12+eNqRAG6l+orknMvj7RISEAMYt3RnZzzem8t6AhCXr9qtmnkp8ujxS3vnsWnMN54yh1y9h9m3/k/Le2bwZaZno9tUTuXLhlhZ8tMi3Kd/cXxznQLWE+08zOKzsdECWDA6Imks2evHZ/+SXeCbncDLpouffd/h0wTgtWPzLfdmfi4q56f2xJu+CZEtqrTFLUGrw+fiBKdwqyDENAY8azsJH9mm+RKgFn16vYjjqxWfQMvemmdzvFxESJIxb2hQ1nDK7iF6/uqajF579xlS+5Lfq8lDio8Qmn9i15hoOALPvfJoNVYvpzkA/fmAKP+OH2n89pBjyraAM1GwBScan3CagUBqC2MLNZ4PTuDJy4ZaWhmO2hi2Z4QCA2qZDIFC+GcxAiyEgZmwIiA+BQCAQ8toUmIUL8SEQCAQCgUAgEAgEAoFAIBAIBAKBQCAQCAQCgUAgEAgEAoFAIBAIBAKBQCAQCAQCgUAgEAgEAoFAIBAIBAKBQCAQCglrOOffDXVyAJh161109y0VIVACED8Cxa2Y+Zo9jpu+fze23fUoZt28kosOJ+WlilDth/BWcM49AP6zsxEWuwB71WiU1YzHE4wxNRLA5rCYNgHMzm8N5/x4uAu/tFaxWbfexT98+F5GcSO+xGswvrDjXR6rn+UA1magoVfva+SOtoMoF0M4cIqj+5APIQ74D3ZBxEjsuP9butReMn/Iht+m+vnMKPHL6WBe4w7x3ndeQjnzwsY4fD0yRoyyQAbHoQMhjJlgQ9mi/1IlAYIHuyBKldj5aOEngJH5qdHwxGP2Lau4zWFBoDcIsaIEO+6/syAN9Pq3/sSNFrdM4lvIeVos9ed4+48D9POIW8LrV96Qckzf5px3vv1njLYEUWZnONoj4YSHY1KVgAP/6kVbSy+cY8oQOuqGFPDhw1+tzgvHdPwhG36HegXDxC+rnV320Vbu3r4TTHRg+EgrRMbQfioMZgUEqwiLBJRYOKxOAV0+ueAS4LKPtvKXzjyXaZUARk5wb900UwmUmsJbemSfIeKWDd+jz/+h4PK0GOuv0yIM0M9Ku4CPDgZgr3ACFqB82tmwVVkwYmQtju/Zg/ChjzGjIghPQIYMjgq7gM4+4JhHgs8rI3DShyprCOL+LrQ5HZj//5bgsUnT2GV7fFwOhuDraceW8+uY2vqZrj9kxc/HDVOHSXd029Oc//MX9yAgS9jZeA8DgBskzpt/twGVNRIkGehuD0Aos4KJgL/ND+fYyPQ50BmEvcoGMGDmCIshE2Aofr0dHu0SwMAJPr3GWvACpZnwdsu6xi0XvhaBFVSeXvD7X/FirL8QEwboZ7hHRv1ICyqGCzj8nxCYhcHjlTF2mICDh3wYPs6OYFiGNyBHBJ0JCPk4At0SmCSj1O+DaA3gzR/8MMph6dbN/KlzL4o+vpFzHrvy9JCb//U2F/t8OlzOmr+K5+IP2fCbVGUzTB0m3PBFlz3G7R4/Tskh9EgBwCFj0lfGQx5hRXtzN6zjysFEhsBRL3hYhlhZgr6PO2CfOgyQOGRvCCVTSsElDqkPeU+AoZAOv3KHoFkCaM0vlwbIbmF5F6iJn56S9tKxwqtx690s351v4/6A5nHTqtM/fDRsyDxNxivU0my4+vuFn3u/52ClWtaf/3hggH6GTvlRVuMEFwXwPhmjRoro7pCAUoaetj7YR1iA/stmpACHv5tDFBhGtRxC3YGDOPjVCzCrqwuVf3wddnB8660tDAC+/PZr/M/nL2a56ouXCTn5Qzb87BWiYeow4UYXXPAAl11OBGUrJEEGO4uhpMaGkmFWeHrD8B31wVLpRLjDB2YVwcpFSB19EKvLIs9ZLGA2Adwfhr3aonkCZIp0+JWdUaFZAmjNL5cGyFFtM2yDEMvLG+xFvjtfX7ukady0XAkKnugzVJ4OxasnwA1Zf+mYaC71FzzeN0A/hVILSieXAIwj7JFhKRcRdkuwuAQEDnkBpx2CKEPqk8FlAaV9bpz5z+1YbOtCp8uFI6NHYeSuFtg4h9PK4ZNlfP31NxgAXPLcs/yVK5ewXPTFW+HMyR+y4ReocuW9DjMy0IuvWMd9vT70WARAYBCGc9R9sRyHjgXgO9IHORyGc3IFQm1dcIyww+7uQ1AQIc6shv/Ddljrh0PyAYHDbjCXw3AJkA4/+8QKzRJAa365NECCAMM2CLG8At2dee985728RdO4abkS1HfYr3me3uPn61c52DI1eAWOhwxVf20y3z1GYA3pmGgu9Sd2dA/QT3FECUSXCKlXAgNgHWmDv9kDcWQJwh0hoKcHttoqWCUJVXsO4uy9TZg1Apg6rgwOK4fNVQaHy4Hm/R04crgXNU4Z5296NZqb6zjnNyVpXpMt5Q7gx5GTP2TDr91emtc6TIVBX2O54Kb1HG29cIoCQqEAfFYLpB4LPv7NcQh2htIrRiDkDSHg9eDDn9zO5t91L1+69QMsf/N5tubSL3G/X8SrtrNRHfRDau3EybNnIOgORQ8QszMEjvYiPLIE4T4BON4BW20V7AJH1b+bowlQN66qPwH8cFw2JZoAU51ydKyvXLmEpUqAhOdW0uQnCACT/HAMs8Pe40bQLkIca4O/oxvWyWX9CeCHYLMZjl/JyRB8vT74LBzgAthBjrEN9gEJbhvuTMiv58MeMIsFvc2+qEAFOQMkGeGgjGNuhrBfhsUmQOqT0XeSxQmUZ4BAVb67O5LgggVOK8fvPnch//rrb7A/n7+YZZrg5cNGRHlZqirBzmLoDIZR4mMQKxzw7nH3C1MYzCpCFoIQSiyQQzwqvLnw+ly5V7O4JUKvuxtulxNBuRQWwZkTX8sw7fP0eABPqsUrWX7qVX9jBNagmOj3HKw0lYnG5mmm9feZV94foJ99DbPQ1RIA7/GBOawIegG5zQOh0gGrNYwJR05h2rZ3MK5ERo01DNcoAZPGlEIQJDAuoO9kD462dKC6pgzOGSNwaM/xAWNNlaPJzoPG8mOQcvKHbPj1Svmtw4wM9O/rljEA+OzCNbzMVoqgxQ45FIbDUYFwXxd8f+uAbLHgoz/cygDgrfBBnJhTB7wJ1IsSrnrjGYY3NmHTxZ/n/zPzkygdY9MtARIhXX7CDKZZAmjN7+JLHuXZNkDPzZpnyAYhvvHpExwZCZMawnvmWQ7N4qa2EMfzLR1Tpnme3uPnHMAyNXgFHGHD1V+siaYkGApkPQG5M04/Q8c8qKx3Ae92IOQoBXcJqDp+HDIL4LOBPvzgE+VY7XGhkp+ELHNYJI5THT4EZI4FEyfiuf0HwGWGsSMdCPb6MamyLLeLu+LqMOgszckfsuF35vjSvNZhRgaqQBhZCdtJP1xyEOESK7o9p8BspUAnA7f0Rt/XE65A7U8fYgd/9H0u2QC80J9sw+x48+E17FMPr+VGSoB0+X34w5WaJYDW/F595WaWbQN08bb3DdkgxDc+Pjmc9843H3mp1UpQz3BRkzy9x8/X9w/5hrvsACIm+iQAJFrOTZfXB7d8syDr74Kb1vNX1y3Luv6iZt2vnwCw8rKrudPtw3PnfwrXfNCEH7y4ji268XZ++xMPsYtu+hL/8avPJKyhxhsu4dNqnGBWEW2ngmg50Qd7Sfp+kmgJN74Ow/7c/CEbfu8tvYTnqw6zNlCZS5BFIBTywN8nYDhz4KTfh/JyF7a+vDJKaNRPf84AQCh3YNIdDzAA2HvTNXz6uqcZALx76wqmVwKkQrr8tEiAfPDLtgG66u6fG1qgFF5iWUneO99znoqcO9IyblqtBGlVhzEmuQx+zlc5UjdE6fIyev0lW75V+OUyAYnVz5evuJJDcuPSv29m+PtL+NrNX+MAsDLUgi0AGtY9w3Zdfx2f/YcNAwb+q4WXcUEQUVpmg8VuQUevBzYbcNUzm9NO1FRfZVH4+bgvJ3/Iht85T72StzocUo+SvTDh4Zsx/unv4+2//4hVMydEiWM4syHQ1ZHw/RP7Dw4AKAdHOUDz4caP/v4Se//eO1np6EiXtTLUAsQcoPjtRRLAitIyG1wuO4JyOOMESIV0+cUmQN3dP48mwIINLzIj84ttEHx93RjOHJD8PpRYLPg4SYIr/GIF6t1bV7AL/vAXXPTBNoR9Plz1t5149cVHWSjgx+1PPMQ+OrobP371j+y6za+xq159nS185jV2zlOvsE9v+Avb1nYY02qcmDGxFG2ngth/qBf7+vpU4eXyB1FhFRH2ngKzOsE67eCdvoTCNHvOJKjBKx9xSyhUQSlnvnnK0yfV5mWk+muT+e7Yq3G1qr9Y/bz0+edYaelpr/5KSRgAsOipZ9jeb32FA8DsP2xg7d++Kcrxhcsu4tOrgkA4hIDE0e314/wnX2JffuGvquWowi9Xf8iGnx51mLGBPjGRsd+MYOyWQ5xLFsAhikDYhw/eyexL8EZNgEz5qZkA+eCXSwNk5AZB4ZWNMOXKKx9xU1OIY/kaLU/T5WWU+lPOfY4RWEM6X2XJpf7i8ZmNp2fQlQ579Hl7qTX6d/Wv17FjtyznAPDFlzazzz77V3bO/77Cpv3iz+yMtc9mHK+H3Pyv6fDL1R+y4adHHeaExZ9Zw6/a2KLKXe75qtOJfPC26wdsUzlAxE893HKI84svfoRftuhnfOGCe7Pa/9+u/VL0c123n+akCBQAxAvUm0s+z9/76iX839/7Mv94xRJNeF/6uUf45y74KV+48CH+yfNWc6156YEbD3H+zQ7O1eBrpDwtRF6/8HPvUDNPLeovGaTV3zbEL8eoqZ9G5GdYmP0AmTHBjdIgqC1MRmzsikGIyWAIBAI1QNT5khATr4LHUEu3BAKBQCAQCAQCgUAgEAgEAoFAIBAIBAKBQCAQCAQCgUAgEAgEAoFAIBAIBAKBQCAQCARCIeD/Az65a03hd/wVAAAAAElFTkSuQmCC',
    size: [464, 134],
    rows: {
      shrimp: [0, 34, 34, 8],
      captain: [34, 58, 42, 8],
      dolphin: [76, 52, 26, 8],
      mantis: [102, 56, 32, 8]
    }
  };

  const params = new URLSearchParams(location.search);
  const forceSecret = (params.get('secret') || '').toLowerCase();
  const forceAll = params.get('secrets') === 'all';
  const forceReset = params.get('secrets') === 'reset';
  const forceEgg = (params.get('egg') || '').toLowerCase();
  const forceDolphin = params.get('dolphin') === '1';
  const forceVisits = parseInt(params.get('visits') || '0', 10) || 0;
  const styleParam = (params.get('secret_style') || '').toLowerCase();
  const UI_STYLE = ['minimal', 'toast', 'badge'].includes(styleParam) ? styleParam : 'badge';

  const calmMq = matchMedia('(prefers-reduced-motion: reduce)');
  const isCalm = () => calmMq.matches || document.documentElement.classList.contains('still');

  function readStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY));
      if (raw && typeof raw === 'object' && raw.found && typeof raw.found === 'object') {
        if (!raw.counts || typeof raw.counts !== 'object') raw.counts = {};
        if (!raw.slides || typeof raw.slides !== 'object') raw.slides = {};
        if (!raw.eggs || typeof raw.eggs !== 'object') raw.eggs = {};
        return raw;
      }
    } catch {}
    return { found: {}, counts: {}, slides: {}, eggs: {} };
  }
  function writeStore(data) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch {}
  }

  if (forceReset) {
    try { localStorage.removeItem(STORE_KEY); } catch {}
  }

  let previewOnly = false;
  let tryWordFn = () => false;
  const sessionCounts = Object.create(null);

  function getFoundIds() {
    const data = readStore();
    const set = new Set(Object.keys(data.found).filter((k) => BY_ID[k]));
    if (forceAll) ALL.forEach((s) => set.add(s.id));
    if (BY_ID[forceSecret]) set.add(forceSecret);
    return [...set];
  }

  function getFoundEggIds() {
    const data = readStore();
    const set = new Set(Object.keys(data.eggs || {}).filter((k) => EGG_BY_ID[k]));
    if (forceAll) EGGS.forEach((e) => set.add(e.id));
    if (EGG_BY_ID[forceEgg]) set.add(forceEgg);
    return [...set];
  }

  function has(id) {
    return getFoundIds().includes(id) || getFoundEggIds().includes(id);
  }

  function bumpVisits() {
    let n = 1;
    try {
      n = (parseInt(localStorage.getItem(VISITS_KEY) || '0', 10) || 0) + 1;
      if (forceVisits > 0) n = forceVisits;
      localStorage.setItem(VISITS_KEY, String(n));
    } catch {}
    return forceVisits > 0 ? forceVisits : n;
  }

  function bumpUnderground() {
    let n = 1;
    try {
      n = (parseInt(localStorage.getItem(UNDERGROUND_KEY) || '0', 10) || 0) + 1;
      localStorage.setItem(UNDERGROUND_KEY, String(n));
    } catch {}
    return n;
  }

  // ---- Styles and subtle tap cues ----
  function ensureStyles() {
    if (document.getElementById('tm-secrets-css')) return;
    const st = document.createElement('style');
    st.id = 'tm-secrets-css';
    st.textContent = `
      #tm-secret-stage{position:fixed;inset:0;pointer-events:none;z-index:45;overflow:hidden}
      #tm-secret-stage i{position:absolute;left:0;top:0;display:block;image-rendering:pixelated;background-repeat:no-repeat;filter:drop-shadow(0 2px 6px rgba(2,10,20,.45));will-change:transform}
      #tm-secret-toast{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:calc(max(14px,env(safe-area-inset-bottom)) + 44px);z-index:60;display:inline-flex;align-items:center;gap:8px;padding:7px 13px;border-radius:999px;border:1px solid #ffcf7099;background:#041629ee;color:#f5fbff;font:600 13px/1.2 "Segoe UI",system-ui,sans-serif;letter-spacing:.01em;opacity:0;transform:translateY(8px);transition:opacity .25s ease,transform .25s ease;pointer-events:none}
      #tm-secret-toast.low{bottom:max(14px,env(safe-area-inset-bottom))}
      #tm-secret-toast.on{opacity:1;transform:none}
      #tm-secret-toast b{color:#ffcf70;font-weight:700}
      #tm-secret-badge{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:60;display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #ffcf7077;background:#041629e8;color:#f5fbff;font:600 13px/1 "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
      #tm-secret-badge:hover{border-color:#5bf4dc;color:#5bf4dc}
      #tm-secret-badge .dot{width:7px;height:7px;border-radius:50%;background:#ffcf70;flex:none}
      #tm-secret-drawer{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:calc(max(14px,env(safe-area-inset-bottom)) + 44px);z-index:61;width:min(324px,calc(100vw - 28px));padding:12px;border-radius:14px;border:1px solid #5bf4dc55;background:#041629f5;color:#f5fbff;font:13px/1.3 "Segoe UI",system-ui,sans-serif;box-shadow:0 16px 42px rgba(0,0,0,.55)}
      #tm-secret-drawer[hidden]{display:none}
      #tm-secret-drawer .hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-weight:650}
      #tm-secret-drawer .hd-left{display:flex;align-items:center;gap:8px}
      #tm-secret-drawer .hd-cnt{color:#ffcf70;font-variant-numeric:tabular-nums}
      #tm-secret-drawer .hd-x{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:1px solid #a3d5e038;border-radius:50%;background:transparent;color:#c2d3e4;font:600 16px/1 "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
      #tm-secret-drawer .hd-x:hover{border-color:#5bf4dc;color:#5bf4dc}
      #tm-secret-drawer .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
      #tm-secret-drawer .sec-hd{display:flex;align-items:center;justify-content:space-between;margin:11px 0 7px;padding-top:9px;border-top:1px solid #a3d5e026;font-weight:650;font-size:12.5px}
      #tm-secret-drawer .grid.eggs{grid-template-columns:repeat(4,1fr)}
      #tm-secret-drawer .cell.egg-cell.got{border-color:#ffd66e88}
      #tm-secret-drawer .cell.egg-cell.got:hover{border-color:#fff0a8;background:#0f2e48}
      #tm-egg-stage{position:fixed;inset:0;pointer-events:none;z-index:46;overflow:hidden}
      .tm-egg-actor{position:absolute;left:0;top:0;padding:0;border:0;background:none;pointer-events:auto;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;will-change:transform}
      .tm-egg-actor::before{content:"";position:absolute;inset:-14px;border-radius:50%;background:radial-gradient(closest-side,#ffc94a66,#ffc94a00);pointer-events:none}
      .tm-egg-actor::after{content:"\u2726";position:absolute;right:-6px;top:-12px;color:#fff3c4;font-size:15px;text-shadow:0 0 8px #ffc94a;pointer-events:none;animation:tm-egg-glint 2.2s ease-in-out infinite}
      .tm-egg-actor .espr{display:block;image-rendering:pixelated;background-repeat:no-repeat;filter:drop-shadow(0 0 10px rgba(255,207,112,.55)) drop-shadow(0 2px 6px rgba(2,10,20,.5));transition:transform .18s ease}
      .tm-egg-actor.shiny .espr{animation:tm-egg-hop .68s cubic-bezier(.22,1.25,.36,1)}
      .tm-egg-actor.shiny[data-egg="shrimp"] .espr{animation:tm-egg-twirl .78s cubic-bezier(.22,1.15,.36,1)}
      .tm-egg-actor.shiny[data-egg="captain"] .espr{animation:tm-egg-sail .85s ease-in-out}
      .tm-egg-actor.shiny[data-egg="dolphin"] .espr{animation:tm-egg-breach .86s cubic-bezier(.28,.84,.42,1)}
      .tm-egg-actor.shiny[data-egg="mantis"] .espr{animation:tm-egg-punch .68s cubic-bezier(.18,1.15,.32,1)}
      @keyframes tm-egg-glint{0%,100%{opacity:.45;transform:scale(.85)}50%{opacity:1;transform:scale(1.22)}}
      @keyframes tm-egg-hop{0%{transform:scale(1) rotate(0deg)}32%{transform:scale(1.28) translateY(-10px) rotate(-12deg)}62%{transform:scale(1.18) translateY(-4px) rotate(10deg)}100%{transform:scale(1) translateY(0) rotate(0deg)}}
      @keyframes tm-egg-twirl{0%{transform:scale(1) rotate(0deg)}35%{transform:scale(1.32) translateY(-12px) rotate(180deg);filter:drop-shadow(0 0 18px #fff2a6) brightness(1.25)}72%{transform:scale(1.15) translateY(-4px) rotate(340deg)}100%{transform:scale(1) translateY(0) rotate(360deg)}}
      @keyframes tm-egg-sail{0%{transform:translateY(0) rotate(0deg) scale(1)}22%{transform:translateY(-8px) rotate(-13deg) scale(1.12);filter:drop-shadow(0 0 18px #ffd978)}52%{transform:translateY(-5px) rotate(11deg) scale(1.08)}78%{transform:translateY(-2px) rotate(-5deg) scale(1.03)}100%{transform:translateY(0) rotate(0deg) scale(1)}}
      @keyframes tm-egg-breach{0%{transform:translateY(0) rotate(0deg) scale(1)}28%{transform:translateY(-24px) rotate(-22deg) scale(1.22);filter:drop-shadow(0 0 18px #ffe58f)}58%{transform:translateY(-18px) rotate(4deg) scale(1.16)}82%{transform:translateY(4px) rotate(18deg) scale(1.04)}100%{transform:translateY(0) rotate(0deg) scale(1)}}
      @keyframes tm-egg-punch{0%{transform:translateX(0) scale(1)}24%{transform:translateX(-9px) scale(.92) rotate(-6deg)}46%{transform:translateX(18px) scale(1.26) rotate(4deg);filter:drop-shadow(0 0 20px #7efcf0) brightness(1.35)}74%{transform:translateX(6px) scale(1.06)}100%{transform:translateX(0) scale(1)}}
      .tm-egg-shockwave{position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px;border-radius:50%;border:2px solid #8efcf2;box-shadow:0 0 16px #5bf4dc,inset 0 0 8px #ffffffaa;pointer-events:none;z-index:66;animation:tm-shockwave .52s cubic-bezier(.12,.82,.25,1) forwards}
      @keyframes tm-shockwave{0%{opacity:1;transform:translate(var(--tx),var(--ty)) scale(.35)}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(3.4)}}
      .tm-shiny-spark.a{background:#7efcf0;box-shadow:0 0 10px #5bf4dc}
      #tm-secret-drawer .dive-log{margin-top:10px;padding-top:8px;border-top:1px solid #a3d5e026;color:#9cc2cf;font:500 11px/1.3 Consolas,"Courier New",monospace;letter-spacing:.02em;text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #tm-secret-drawer .dive-log b{color:#ffcf70;font-weight:600}
      #tm-biolum-canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:41}
      .tm-music-note{position:fixed;left:0;top:0;pointer-events:none;z-index:54;color:#ffe28a;font:700 14px/1 "Segoe UI",system-ui,sans-serif;text-shadow:0 0 10px #ffb84d;animation:tm-note-float 1.65s ease-out forwards}
      @keyframes tm-note-float{0%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(.7)}18%{opacity:.95}100%{opacity:0;transform:translate(calc(var(--tx) + var(--dx)),calc(var(--ty) - 38px)) scale(1.15)}}
      .tm-shiny-spark{position:fixed;left:0;top:0;width:7px;height:7px;margin:-3.5px;pointer-events:none;z-index:66;background:#fff5c2;box-shadow:0 0 10px #ffc94a;border-radius:1px;animation:tm-shiny-pop .72s cubic-bezier(.14,.84,.28,1) forwards}
      .tm-shiny-spark.g{background:#ffc430}
      @keyframes tm-shiny-pop{0%{opacity:1;transform:translate(var(--tx),var(--ty)) scale(1.15) rotate(0deg)}100%{opacity:0;transform:translate(calc(var(--tx) + var(--dx)),calc(var(--ty) + var(--dy))) scale(.2) rotate(135deg)}}
      #tm-secret-drawer .cell{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:66px;padding:6px 4px;border-radius:10px;border:1px solid #a3d5e02e;background:#071f36;color:#9cc2cf;font:600 11px/1.1 "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
      #tm-secret-drawer .cell.got{border-color:#ffcf7066;color:#f5fbff}
      #tm-secret-drawer .cell.got:hover{border-color:#5bf4dc;background:#0b2c49}
      #tm-secret-drawer .cell.locked{cursor:default;color:#7da0b2}
      #tm-secret-drawer .spr-box{display:flex;align-items:center;justify-content:center;width:48px;height:34px}
      #tm-secret-drawer .spr{display:block;image-rendering:pixelated;background-repeat:no-repeat;flex:none}
      #tm-secret-drawer .cell.locked .spr{filter:brightness(0) drop-shadow(0 0 1px rgba(163,213,224,.42));opacity:.92}
      .tm-tap-cue{position:fixed;left:0;top:0;pointer-events:none;z-index:55;border-radius:50%}
      .tm-tap-cue.sun{width:28px;height:28px;margin:-14px;border:2px solid #fff3b8;box-shadow:0 0 14px #ffcf70cc;animation:tm-cue-sun .55s ease-out forwards}
      @keyframes tm-cue-sun{0%{opacity:.95;transform:translate(var(--tx),var(--ty)) scale(.55)}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(2.1)}}
      .tm-tap-cue.star{width:6px;height:6px;margin:-3px;background:#ffcf70;box-shadow:0 0 8px #ffcf70cc;animation:tm-cue-pop .5s ease-out forwards}
      .tm-tap-cue.ember{width:6px;height:6px;margin:-3px;background:#ffae52;box-shadow:0 0 7px #ff7a1ebb;animation:tm-cue-up .55s ease-out forwards}
      @keyframes tm-cue-up{0%{opacity:.95;transform:translate(var(--tx),var(--ty)) scale(.7)}100%{opacity:0;transform:translate(var(--tx),calc(var(--ty) - 24px)) scale(1.25)}}
      @keyframes tm-cue-pop{0%{opacity:.95;transform:translate(var(--tx),var(--ty)) scale(.6)}50%{opacity:1;transform:translate(var(--tx),var(--ty)) scale(1.5)}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(.4)}}
      @media(max-width:800px){#tm-secret-badge{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 48px)}#tm-secret-drawer{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 92px)}#tm-secret-toast{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 92px)}#tm-secret-toast.low{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 48px)}}
      .tm-fb-speech{position:absolute;left:0;top:0;display:inline-flex;align-items:center;padding:6px 11px;border:2px solid #0b1220;border-radius:12px;background:#ffffff;color:#0b1220;font:700 13px/1.15 "Segoe UI",system-ui,sans-serif;letter-spacing:-.01em;white-space:nowrap;box-shadow:0 5px 14px rgba(2,8,18,.44);pointer-events:none;opacity:0;will-change:transform,opacity;transition:opacity .18s ease}.tm-fb-speech svg{position:absolute;bottom:-10px;left:14px;width:15px;height:11px;overflow:visible;pointer-events:none}.tm-fb-speech.flip svg{left:auto;right:14px;transform:scaleX(-1)}@media(max-width:800px){.tm-fb-speech{font-size:11.5px;padding:5px 9px;border-radius:10px}}
      #tm-secret-badge.pulse{animation:tm-badge-pop .75s ease-out}
      @keyframes tm-badge-pop{0%{transform:scale(1);box-shadow:0 0 0 0 rgba(255,207,112,.75);border-color:#ffcf70}45%{transform:scale(1.12);box-shadow:0 0 0 12px rgba(255,207,112,0);border-color:#fff3b8}100%{transform:scale(1);box-shadow:0 0 0 0 rgba(255,207,112,0)}}
      #tm-unlock-cine{position:fixed;inset:0;z-index:65;pointer-events:none;display:grid;place-items:center;opacity:0;transition:opacity .24s ease;overflow:hidden}
      #tm-unlock-cine.on{opacity:1}
      #tm-unlock-cine.out{opacity:0;transition:opacity .45s ease}
      #tm-unlock-cine .vig{position:absolute;inset:0;background:radial-gradient(circle at 50% 48%,rgba(255,207,112,.1) 0%,rgba(3,18,36,.48) 36%,rgba(2,10,22,.74) 100%);transition:background .35s ease}
      #tm-unlock-cine.revealed .vig{background:radial-gradient(circle at 50% 48%,rgba(255,207,112,.22) 0%,rgba(3,18,36,.42) 34%,rgba(2,10,22,.68) 100%)}
      #tm-unlock-cine .flash{position:absolute;left:50%;top:46%;width:min(620px,120vw);height:min(620px,120vw);margin-left:calc(min(620px,120vw) / -2);margin-top:calc(min(620px,120vw) / -2);border-radius:50%;background:radial-gradient(circle,rgba(255,248,210,.85) 0%,rgba(255,207,112,.42) 32%,transparent 70%);opacity:0;pointer-events:none}
      #tm-unlock-cine.revealed .flash{animation:tm-cine-flash .52s ease-out forwards}
      #tm-unlock-cine .stage{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px 32px}
      #tm-unlock-cine .charge{position:absolute;left:50%;top:44%;width:156px;height:156px;margin:-78px 0 0 -78px;border-radius:50%;border:1.5px dashed rgba(255,207,112,.65);box-shadow:0 0 24px rgba(255,207,112,.25);animation:tm-cine-charge .85s ease-in forwards}
      #tm-unlock-cine.revealed .charge{opacity:0;animation:none}
      #tm-unlock-cine .rays{position:absolute;left:50%;top:44%;width:min(480px,94vw);height:min(480px,94vw);margin-left:calc(min(480px,94vw) / -2);margin-top:calc(min(480px,94vw) / -2);border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,207,112,.24) 0deg 10deg,transparent 10deg 24deg);-webkit-mask-image:radial-gradient(circle,rgba(0,0,0,1) 0%,rgba(0,0,0,.55) 38%,transparent 70%);mask-image:radial-gradient(circle,rgba(0,0,0,1) 0%,rgba(0,0,0,.55) 38%,transparent 70%);opacity:0;scale:.25}
      #tm-unlock-cine.revealed .rays{opacity:1;scale:1;animation:tm-cine-rays 9s linear infinite,tm-cine-burst .5s cubic-bezier(.16,1,.3,1) both}
      #tm-unlock-cine .ring{position:absolute;left:50%;top:44%;width:90px;height:90px;margin:-45px 0 0 -45px;border-radius:50%;border:2px solid #ffe799;box-shadow:0 0 26px rgba(255,207,112,.75),inset 0 0 18px rgba(255,207,112,.35);opacity:0}
      #tm-unlock-cine.revealed .ring{animation:tm-cine-ring .95s cubic-bezier(.16,1,.3,1) forwards}
      #tm-unlock-cine .ring.r2{border-width:1px;border-color:#5bf4dc99;box-shadow:0 0 16px rgba(91,244,220,.45)}
      #tm-unlock-cine.revealed .ring.r2{animation-delay:.1s}
      #tm-unlock-cine .sparks{position:absolute;left:50%;top:44%;width:0;height:0}
      #tm-unlock-cine .sparks i{position:absolute;left:0;top:0;width:5px;height:5px;margin:-2.5px;background:#ffe9a3;box-shadow:0 0 8px #ffcf70;image-rendering:pixelated;opacity:0}
      #tm-unlock-cine.revealed .sparks i{animation:tm-cine-spark .95s cubic-bezier(.12,.82,.25,1) var(--d,0s) forwards}
      #tm-unlock-cine .sparks i.a{background:#5bf4dc;box-shadow:0 0 8px #5bf4dc}
      #tm-unlock-cine .hero{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;min-height:104px;animation:tm-cine-wiggle .85s ease-in-out both}
      #tm-unlock-cine .hero .spr{display:block;image-rendering:pixelated;background-repeat:no-repeat;filter:brightness(0) drop-shadow(0 0 2px #ffcf70) drop-shadow(0 0 14px rgba(255,207,112,.75));transition:filter .16s ease}
      #tm-unlock-cine.revealed .hero{animation:tm-cine-reveal .52s cubic-bezier(.18,1.32,.32,1) both}
      #tm-unlock-cine.revealed .hero .spr{filter:drop-shadow(0 0 22px rgba(255,207,112,.68)) drop-shadow(0 6px 16px rgba(2,10,22,.72))}
      #tm-unlock-cine .meta{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
      #tm-unlock-cine .kicker{color:#ffcf70;font:700 11px/1 "Segoe UI",system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;text-shadow:0 2px 10px rgba(2,10,22,.85)}
      #tm-unlock-cine .title{color:#f5fbff;font:700 clamp(22px,4.2vw,30px)/1.05 "Segoe UI",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;text-shadow:0 3px 16px rgba(2,10,22,.9)}
      #tm-unlock-cine.revealed .meta{animation:tm-cine-text .42s cubic-bezier(.16,1,.3,1) both}
      #tm-unlock-cine .rule{width:88px;height:1px;background:linear-gradient(90deg,transparent,#ffcf70,transparent);opacity:0;transform:scaleX(0)}
      #tm-unlock-cine.revealed .rule{animation:tm-cine-rule .45s ease-out .06s both}
      @keyframes tm-cine-charge{0%{opacity:.25;transform:scale(1.35) rotate(0deg)}85%{opacity:.95;transform:scale(.72) rotate(135deg)}100%{opacity:1;transform:scale(.58) rotate(165deg)}}
      @keyframes tm-cine-wiggle{0%{opacity:0;transform:scale(.55)}22%{opacity:1;transform:scale(.94) rotate(-4deg)}42%{transform:scale(.98) rotate(4deg)}60%{transform:scale(1.03) rotate(-5deg)}76%{transform:scale(1.08) rotate(5deg)}90%{transform:scale(.92) rotate(-2deg)}100%{transform:scale(.86) rotate(0deg)}}
      @keyframes tm-cine-reveal{0%{transform:scale(.76)}55%{transform:scale(1.18)}100%{transform:scale(1)}}
      @keyframes tm-cine-flash{0%{opacity:1;transform:scale(.7)}100%{opacity:0;transform:scale(1.45)}}
      @keyframes tm-cine-rays{to{transform:rotate(360deg)}}
      @keyframes tm-cine-burst{0%{opacity:0;scale:.25}100%{opacity:1;scale:1}}
      @keyframes tm-cine-ring{0%{opacity:.95;transform:scale(.4)}100%{opacity:0;transform:scale(3.6)}}
      @keyframes tm-cine-text{0%{opacity:0;transform:translateY(8px) scale(.92)}100%{opacity:1;transform:none}}
      @keyframes tm-cine-rule{0%{transform:scaleX(0);opacity:0}100%{transform:scaleX(1);opacity:1}}
      @keyframes tm-cine-spark{0%{opacity:1;transform:translate(0,0) scale(1.2)}100%{opacity:0;transform:translate(var(--sx),var(--sy)) scale(.3)}}
      #tm-unlock-cine.calm .charge,#tm-unlock-cine.calm .rays,#tm-unlock-cine.calm .ring,#tm-unlock-cine.calm .sparks,#tm-unlock-cine.calm .flash{display:none}
      #tm-unlock-cine.calm .hero,#tm-unlock-cine.calm .meta,#tm-unlock-cine.calm .rule{animation:none}
      @media print{#tm-biolum-canvas,#tm-secret-stage,#tm-secret-speech-layer,#tm-secret-toast,#tm-secret-badge,#tm-secret-drawer,#tm-unlock-cine,.tm-tap-cue{display:none!important}}
    `;
    document.head.appendChild(st);
  }

  function spawnTapCue(x, y, kind) {
    if (isCalm()) return;
    ensureStyles();
    const dot = document.createElement('span');
    dot.className = 'tm-tap-cue ' + kind;
    dot.setAttribute('aria-hidden', 'true');
    dot.style.setProperty('--tx', Math.round(x) + 'px');
    dot.style.setProperty('--ty', Math.round(y) + 'px');
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 600);
  }

  // ---- Fallback multi-friend sprite renderer + speech bubbles (for pages without #world, e.g. underground.html) ----
  const FB_QUOTES = {
    hamster: 'HUSS HUSS HUSS!',
    turtle: 'The One Piece is real!',
    mercat: 'Santa Santa!',
    shark: 'Rawr!',
    orca: "What's that Einstein?",
    puffer: "It's joever.",
    megalodon: "I'm a Megalodon.",
    crab: "Hi, I'm Adam.",
    whaleshark: 'Just think about it.'
  };
  let fbLayer = null;
  let fbSpeechLayer = null;
  let fbRaf = 0;
  let fbLast = 0;
  const fbActors = [];

  function makeFbSpeech(name) {
    if (!fbSpeechLayer) {
      fbSpeechLayer = document.createElement('div');
      fbSpeechLayer.id = 'tm-secret-speech-layer';
      fbSpeechLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:52;overflow:hidden';
      document.body.appendChild(fbSpeechLayer);
    }
    const el = document.createElement('div');
    el.className = 'tm-fb-speech';
    el.dataset.for = name;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    const txt = document.createElement('span');
    txt.textContent = (window.FRIEND_SHEET && window.FRIEND_SHEET.quotes && window.FRIEND_SHEET.quotes[name]) || FB_QUOTES[name] || '';
    el.appendChild(txt);
    const ns = 'http://www.w3.org/2000/svg';
    const tail = document.createElementNS(ns, 'svg');
    tail.setAttribute('viewBox', '0 0 15 11');
    tail.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M2 0 L13 0 C10 5 6 8.5 1 10.5 C3 7 3.8 3.5 2 0 Z');
    p.setAttribute('fill', '#ffffff');
    p.setAttribute('stroke', '#0b1220');
    p.setAttribute('stroke-width', '2');
    p.setAttribute('stroke-linejoin', 'round');
    const cap = document.createElementNS(ns, 'path');
    cap.setAttribute('d', 'M1.5 0 L13.5 0');
    cap.setAttribute('stroke', '#ffffff');
    cap.setAttribute('stroke-width', '3');
    tail.appendChild(p);
    tail.appendChild(cap);
    el.appendChild(tail);
    fbSpeechLayer.appendChild(el);
    return el;
  }

  function placeFbSpeech(actor) {
    const el = actor.speechEl;
    const W = innerWidth, H = innerHeight;
    const bw = el.offsetWidth || 110, bh = el.offsetHeight || 28;
    let bx = actor.x + actor.w * 0.5 - bw * 0.32;
    const flip = bx + bw > W - 10;
    if (flip) bx = actor.x + actor.w * 0.5 - bw * 0.68;
    bx = Math.max(8, Math.min(Math.max(8, W - bw - 8), bx));
    const by = Math.max(8, Math.min(Math.max(8, H - bh - 16), actor.y - bh - 12));
    el.classList.toggle('flip', flip);
    el.style.transform = `translate(${Math.round(bx)}px,${Math.round(by)}px)`;
  }

  function tickFb(now) {
    fbRaf = 0;
    if (!fbActors.length || document.hidden) return;
    const dt = Math.min(0.08, (now - fbLast) / 1000);
    fbLast = now;
    const W = innerWidth;
    for (let i = fbActors.length - 1; i >= 0; i--) {
      const a = fbActors[i];
      if (!isCalm()) {
        a.elapsed += dt;
        a.x += a.dir * a.speed * dt;
        const f = Math.floor(a.elapsed * 4.5) % Math.min(4, a.frames || 4);
        a.y = a.y0 + Math.sin(a.elapsed * 2.1 + a.phase) * 5;
        a.el.style.backgroundPosition = `${-Math.round(f * a.rw * a.k)}px ${-Math.round(a.row * a.k)}px`;
        a.el.style.transform = `translate(${Math.round(a.x)}px,${Math.round(a.y)}px)${a.dir < 0 ? ' scaleX(-1)' : ''}`;
        if (a.speakUntil > a.elapsed) {
          placeFbSpeech(a);
          a.speechEl.style.opacity = '1';
        } else if (a.speakUntil >= 0) {
          a.speakUntil = -1;
          a.speechEl.style.opacity = '0';
        }
        if (a.dir > 0 ? a.x > W + 36 : a.x < -a.w - 36) {
          a.el.remove();
          a.speechEl.remove();
          fbActors.splice(i, 1);
        }
      }
    }
    if (fbActors.length) fbRaf = requestAnimationFrame(tickFb);
  }

  function summonFallback(name) {
    const info = window.FRIEND_SHEET;
    if (!info || !info.rows || !info.rows[name]) return false;
    ensureStyles();
    if (!fbLayer) {
      fbLayer = document.createElement('div');
      fbLayer.id = 'tm-secret-stage';
      fbLayer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(fbLayer);
      document.addEventListener('click', (e) => {
        if (!fbActors.length || isInteractiveTarget(e.target)) return;
        const pad = innerWidth <= 800 ? 14 : 10;
        for (let i = fbActors.length - 1; i >= 0; i--) {
          const a = fbActors[i];
          if (e.clientX >= a.x - pad && e.clientX <= a.x + a.w + pad && e.clientY >= a.y - pad && e.clientY <= a.y + a.h + pad) {
            playFriendSound(a.name);
            placeFbSpeech(a);
            a.speechEl.style.opacity = '1';
            a.speakUntil = a.elapsed + 2.8;
            if (isCalm()) {
              clearTimeout(a.stillSpeechT);
              a.stillSpeechT = setTimeout(() => { a.speechEl.style.opacity = '0'; }, 2400);
            }
            break;
          }
        }
      });
    }

    const existing = fbActors.find((a) => a.name === name);
    if (existing) {
      placeFbSpeech(existing);
      existing.speechEl.style.opacity = '1';
      existing.speakUntil = existing.elapsed + 2.8;
      return true;
    }

    const [row, rw, rh, frames] = info.rows[name];
    const [sw, sh] = info.size;
    const isSm = innerWidth <= 800;
    const k = name === 'whaleshark' ? (isSm ? 1.45 : 2.15) : (isSm ? 1.2 : 1.8);
    const w = Math.round(rw * k), h = Math.round(rh * k);
    const W = innerWidth, H = innerHeight;
    const yMin = isSm ? 92 : 100;
    const yMax = Math.max(yMin + 12, H - h - (isSm ? 104 : 68));
    let bestY = yMin, bestGap = -999;
    for (let y = yMin; y <= yMax; y += 14) {
      let minGap = 999;
      for (const o of fbActors) {
        const g = Math.abs((y + h * 0.5) - (o.y + o.h * 0.5)) - (h + o.h) * 0.5;
        if (g < minGap) minGap = g;
      }
      if (minGap > bestGap) { bestGap = minGap; bestY = y; }
    }
    const dir = fbActors.length % 2 === 0 ? 1 : -1;
    const el = document.createElement('i');
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.backgroundImage = `url(${info.sheet})`;
    el.style.backgroundSize = `${Math.round(sw * k)}px ${Math.round(sh * k)}px`;
    el.style.backgroundPosition = `0px ${-Math.round(row * k)}px`;
    fbLayer.appendChild(el);

    const speechEl = makeFbSpeech(name);
    const actor = {
      name, el, speechEl, row, rw, k, w, h, frames, dir,
      x: isCalm() ? Math.round((W - w) / 2) : (dir > 0 ? -w * 0.15 : W - w * 0.85),
      y: bestY, y0: bestY, speed: isSm ? 20 : 34, elapsed: 0, phase: fbActors.length * 1.1, speakUntil: -1, stillSpeechT: 0
    };
    el.style.transform = `translate(${Math.round(actor.x)}px,${Math.round(actor.y)}px)${dir < 0 ? ' scaleX(-1)' : ''}`;
    fbActors.push(actor);

    if (isCalm()) {
      setTimeout(() => {
        const idx = fbActors.indexOf(actor);
        if (idx >= 0) { fbActors.splice(idx, 1); actor.el.remove(); actor.speechEl.remove(); }
      }, 9000);
      return true;
    }
    fbLast = performance.now();
    if (!fbRaf) fbRaf = requestAnimationFrame(tickFb);
    return true;
  }

  function summonCreature(name) {
    if (window.FRIEND && typeof window.FRIEND.call === 'function') {
      const ok = window.FRIEND.call(name);
      if (ok) return true;
    }
    return summonFallback(name);
  }

  // ---- UI feedback and Glossary Drawer ----
  let toastEl = null;
  let toastTimer = 0;
  let badgeEl = null;
  let drawerEl = null;

  function showToast(name, total) {
    if (UI_STYLE === 'minimal') return;
    ensureStyles();
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'tm-secret-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.classList.toggle('low', UI_STYLE === 'toast');
    const meta = BY_ID[name] || { label: name };
    toastEl.innerHTML = `<b>${meta.label}</b><span>${total} / ${ALL.length}</span>`;
    clearTimeout(toastTimer);
    requestAnimationFrame(() => toastEl.classList.add('on'));
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 3400);
  }

  function closeDrawer() {
    if (!drawerEl || drawerEl.hidden) return;
    drawerEl.hidden = true;
    badgeEl?.setAttribute('aria-expanded', 'false');
  }

  function renderDrawer() {
    if (!drawerEl) return;
    const found = new Set(getFoundIds());
    const sheet = window.FRIEND_SHEET;
    drawerEl.innerHTML =
      `<div class="hd"><span class="hd-left">Friends <span class="hd-cnt">${found.size} / ${ALL.length}</span></span>` +
      `<button type="button" class="hd-x" aria-label="Close friends glossary">&times;</button></div>` +
      `<div class="grid"></div>`;
    drawerEl.querySelector('.hd-x').onclick = closeDrawer;

    const grid = drawerEl.querySelector('.grid');
    ALL.forEach((item) => {
      const got = found.has(item.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell ' + (got ? 'got' : 'locked');
      btn.dataset.friend = item.id;
      btn.disabled = !got;
      btn.setAttribute('aria-label', got ? `Summon ${item.label}` : 'Undiscovered friend');

      const box = document.createElement('span');
      box.className = 'spr-box';
      if (sheet && sheet.rows && sheet.rows[item.id]) {
        const [row, w, h] = sheet.rows[item.id];
        const scale = Math.min(46 / w, 32 / h);
        const spr = document.createElement('span');
        spr.className = 'spr';
        spr.style.width = Math.round(w * scale) + 'px';
        spr.style.height = Math.round(h * scale) + 'px';
        spr.style.backgroundImage = `url(${sheet.sheet})`;
        spr.style.backgroundSize = `${Math.round(sheet.size[0] * scale)}px ${Math.round(sheet.size[1] * scale)}px`;
        spr.style.backgroundPosition = `0px ${-Math.round(row * scale)}px`;
        box.appendChild(spr);
      } else {
        box.textContent = '?';
      }
      btn.appendChild(box);

      const lbl = document.createElement('span');
      lbl.textContent = got ? item.label : '???';
      btn.appendChild(lbl);

      if (got) {
        btn.onclick = () => {
          summonCreature(item.id);
          closeDrawer();
        };
      }
      grid.appendChild(btn);
    });

    // Easter Eggs section below Friends
    const foundEggs = new Set(getFoundEggIds());
    const secHd = document.createElement('div');
    secHd.className = 'sec-hd';
    secHd.innerHTML = `<span>Easter Eggs</span><span class="hd-cnt">${foundEggs.size} / ${EGGS.length}</span>`;
    drawerEl.appendChild(secHd);

    const eggGrid = document.createElement('div');
    eggGrid.className = 'grid eggs';
    EGGS.forEach((egg) => {
      const got = foundEggs.has(egg.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell egg-cell ' + (got ? 'got' : 'locked');
      btn.dataset.egg = egg.id;
      btn.disabled = !got;
      btn.setAttribute('aria-label', got ? `Summon ${egg.label}` : 'Undiscovered easter egg');

      const box = document.createElement('span');
      box.className = 'spr-box';
      const [row, w, h] = EGG_SHEET.rows[egg.id];
      const scale = Math.min(46 / w, 32 / h);
      const spr = document.createElement('span');
      spr.className = 'spr';
      spr.style.width = Math.round(w * scale) + 'px';
      spr.style.height = Math.round(h * scale) + 'px';
      spr.style.backgroundImage = `url(${EGG_SHEET.sheet})`;
      spr.style.backgroundSize = `${Math.round(EGG_SHEET.size[0] * scale)}px ${Math.round(EGG_SHEET.size[1] * scale)}px`;
      spr.style.backgroundPosition = `0px ${-Math.round(row * scale)}px`;
      box.appendChild(spr);
      btn.appendChild(box);

      const lbl = document.createElement('span');
      lbl.textContent = got ? egg.label : '???';
      btn.appendChild(lbl);

      if (got) {
        btn.onclick = (ev) => {
          const r = btn.getBoundingClientRect();
          playShinySound();
          spawnShinyBurst(r.left + r.width / 2, r.top + r.height / 2);
          summonEgg(egg.id, { shinyOnSpawn: true });
          closeDrawer();
        };
      }
      eggGrid.appendChild(btn);
    });
    drawerEl.appendChild(eggGrid);

    const log = getDiveLog();
    const logEl = document.createElement('div');
    logEl.className = 'dive-log';
    const vLabel = log.visits === 1 ? '1 visit' : `${log.visits.toLocaleString()} visits`;
    logEl.innerHTML = `High <b>${formatVertical(log.maxAltM)}</b> &middot; Deep <b>${formatVertical(log.maxDepthM)}</b> &middot; <b>${vLabel}</b>`;
    drawerEl.appendChild(logEl);
  }

  function syncBadge() {
    if (UI_STYLE !== 'badge' && !forceAll) return;
    const found = getFoundIds();
    ensureStyles();
    if (!badgeEl) {
      badgeEl = document.createElement('button');
      badgeEl.id = 'tm-secret-badge';
      badgeEl.type = 'button';
      badgeEl.setAttribute('aria-label', 'Friends glossary');
      badgeEl.setAttribute('aria-expanded', 'false');
      badgeEl.onclick = () => {
        if (!drawerEl) {
          drawerEl = document.createElement('div');
          drawerEl.id = 'tm-secret-drawer';
          drawerEl.setAttribute('role', 'region');
          drawerEl.setAttribute('aria-label', 'Friends glossary');
          drawerEl.hidden = true;
          document.body.appendChild(drawerEl);
        }
        renderDrawer();
        drawerEl.hidden = !drawerEl.hidden;
        badgeEl.setAttribute('aria-expanded', String(!drawerEl.hidden));
      };
      document.body.appendChild(badgeEl);
      document.addEventListener('pointerdown', (e) => {
        if (!drawerEl || drawerEl.hidden) return;
        if (drawerEl.contains(e.target) || badgeEl.contains(e.target)) return;
        closeDrawer();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDrawer();
      });
    }
    const eggCount = getFoundEggIds().length;
    badgeEl.innerHTML = `<span class="dot"></span><span>${found.length + eggCount} / ${ALL.length + EGGS.length}</span>`;
    if (drawerEl && !drawerEl.hidden) renderDrawer();
  }

  // ---- Original golden chest-opening Web Audio fanfare & Roblox-style unboxing cinematic ----
  let sfxCtx = null;
  function getSfxCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      if (!sfxCtx) sfxCtx = new AC();
      if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
    } catch {}
    return sfxCtx;
  }

  function playUnlockSound(revealDelaySec) {
    try {
      const ctx = getSfxCtx();
      if (!ctx) return;
      const now = ctx.currentTime + 0.01;
      const drop = now + (revealDelaySec || 0.85);
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.28, now);
      master.connect(ctx.destination);

      // Phase 1: Anticipation latch pop + rising golden shimmer swell up to the reveal drop
      const latch = ctx.createOscillator();
      const latchG = ctx.createGain();
      latch.type = 'sine';
      latch.frequency.setValueAtTime(145, now);
      latch.frequency.exponentialRampToValueAtTime(55, now + 0.1);
      latchG.gain.setValueAtTime(0.0001, now);
      latchG.gain.linearRampToValueAtTime(0.45, now + 0.008);
      latchG.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      latch.connect(latchG);
      latchG.connect(master);
      latch.start(now);
      latch.stop(now + 0.13);

      const riser = ctx.createOscillator();
      const riserG = ctx.createGain();
      riser.type = 'triangle';
      riser.frequency.setValueAtTime(293.66, now + 0.03);
      riser.frequency.exponentialRampToValueAtTime(587.33, drop);
      riserG.gain.setValueAtTime(0.0001, now + 0.03);
      riserG.gain.linearRampToValueAtTime(0.18, drop - 0.04);
      riserG.gain.exponentialRampToValueAtTime(0.0001, drop + 0.06);
      riser.connect(riserG);
      riserG.connect(master);
      riser.start(now + 0.03);
      riser.stop(drop + 0.08);

      // Airy golden light whoosh sweeping up right into the reveal flash
      const nLen = Math.floor(ctx.sampleRate * (revealDelaySec + 0.45));
      const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const ch = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) ch[i] = (Math.random() * 2 - 1);
      const noise = ctx.createBufferSource();
      noise.buffer = nBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.8, now);
      bp.frequency.setValueAtTime(380, now + 0.04);
      bp.frequency.exponentialRampToValueAtTime(3800, drop + 0.18);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.24, drop);
      nGain.gain.exponentialRampToValueAtTime(0.0001, drop + 0.42);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(master);
      noise.start(now);
      noise.stop(drop + 0.44);

      // Phase 2 (at the color reveal flash): Chest-opening golden chord bloom + crystalline loot arpeggio
      const boom = ctx.createOscillator();
      const boomG = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(160, drop);
      boom.frequency.exponentialRampToValueAtTime(48, drop + 0.16);
      boomG.gain.setValueAtTime(0.0001, drop);
      boomG.gain.linearRampToValueAtTime(0.5, drop + 0.01);
      boomG.gain.exponentialRampToValueAtTime(0.0001, drop + 0.18);
      boom.connect(boomG);
      boomG.connect(master);
      boom.start(drop);
      boom.stop(drop + 0.2);

      const padBus = ctx.createGain();
      padBus.gain.setValueAtTime(0.0001, drop);
      padBus.gain.linearRampToValueAtTime(0.38, drop + 0.16);
      padBus.gain.exponentialRampToValueAtTime(0.0001, drop + 1.85);
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.setValueAtTime(6.4, drop);
      lfoG.gain.setValueAtTime(0.06, drop);
      lfo.connect(lfoG);
      lfoG.connect(padBus.gain);
      lfo.start(drop);
      lfo.stop(drop + 1.88);
      padBus.connect(master);

      const chord = [293.66, 440.0, 587.33, 739.99, 880.0, 1318.51];
      chord.forEach((freq, idx) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g = ctx.createGain();
        osc1.type = idx < 2 ? 'triangle' : 'sine';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, drop);
        osc2.frequency.setValueAtTime(freq * 1.004, drop);
        g.gain.setValueAtTime(idx < 2 ? 0.18 : 0.14, drop);
        osc1.connect(g);
        osc2.connect(g);
        g.connect(padBus);
        osc1.start(drop);
        osc2.start(drop);
        osc1.stop(drop + 1.88);
        osc2.stop(drop + 1.88);
      });

      const arp = [587.33, 739.99, 880.0, 987.77, 1174.66, 1479.98, 1760.0];
      arp.forEach((freq, idx) => {
        const t0 = drop + 0.03 + idx * 0.06;
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        over.frequency.setValueAtTime(freq * 2, t0);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.22, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.26, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.52);
        osc.connect(g);
        over.connect(og);
        og.connect(g);
        g.connect(master);
        osc.start(t0);
        over.start(t0);
        osc.stop(t0 + 0.55);
        over.stop(t0 + 0.55);
      });
    } catch {}
  }

  let cineEl = null;
  let cineTimers = [];
  let cineAnimId = 0;
  function clearCine() {
    cineTimers.forEach((t) => clearTimeout(t));
    cineTimers = [];
    if (cineAnimId) {
      clearInterval(cineAnimId);
      cineAnimId = 0;
    }
    if (cineEl) {
      cineEl.remove();
      cineEl = null;
    }
  }

  function playShinySound() {
    try {
      const ctx = getSfxCtx();
      if (!ctx) return;
      const now = ctx.currentTime + 0.01;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.24, now);
      master.connect(ctx.destination);
      // Crystalline shiny star sparkle cascade (B5 -> E6 -> G#6 -> B6 -> E7 -> G#7 -> B7)
      const notes = [987.77, 1318.51, 1661.22, 1975.53, 2637.02, 3322.44, 3951.07];
      notes.forEach((freq, i) => {
        const t0 = now + i * 0.048;
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        over.frequency.setValueAtTime(freq * 1.5, t0);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.18, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.32, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
        osc.connect(g);
        over.connect(og);
        og.connect(g);
        g.connect(master);
        osc.start(t0);
        over.start(t0);
        osc.stop(t0 + 0.45);
        over.stop(t0 + 0.45);
      });
    } catch {}
  }

  function spawnShinyBurst(x, y) {
    if (isCalm()) return;
    ensureStyles();
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + (i % 2 ? 0.14 : -0.1);
      const dist = 28 + (i % 3) * 16;
      const sp = document.createElement('span');
      sp.className = 'tm-shiny-spark' + (i % 2 ? ' g' : '');
      sp.setAttribute('aria-hidden', 'true');
      sp.style.setProperty('--tx', Math.round(x) + 'px');
      sp.style.setProperty('--ty', Math.round(y) + 'px');
      sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist) + 'px');
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 760);
    }
  }

  let eggStage = null;
  let eggRaf = 0;
  let eggLast = 0;
  const eggActors = [];

  function stepEggs(now) {
    const dt = Math.min(0.1, Math.max(0, (now - eggLast) / 1000));
    eggLast = now;
    const still = isCalm();
    for (let i = eggActors.length - 1; i >= 0; i--) {
      const a = eggActors[i];
      if (!still) a.t += dt;
      else a.t += dt * 0.35;
      const p = a.t / a.dur;
      if (p >= 1 && !a.persistent) {
        a.el.remove();
        eggActors.splice(i, 1);
        continue;
      }
      let x, y, flip;
      if (a.persistent) {
        // Gentle out-and-back patrol in open water (like the golden shrimp)
        const cyc = (a.t / a.dur) % 1;
        const u = cyc < 0.5 ? cyc * 2 : 2 - cyc * 2;
        x = a.x0 + (a.x1 - a.x0) * u;
        y = a.y0 + Math.sin(a.t * 1.9 + a.seed) * 7;
        flip = cyc >= 0.5;
      } else {
        x = a.x0 + (a.x1 - a.x0) * p;
        y = a.y0 + Math.sin(a.t * 2.4 + a.seed) * 8;
        flip = a.dir < 0;
      }
      const frame = still ? 0 : Math.floor(a.t * 6.5) % a.frames;
      let extraY = 0, rot = 0;
      if (!still) {
        if (a.id === 'captain') rot = Math.sin(a.t * 2.4 + a.seed) * 4.2;
        else if (a.id === 'dolphin') {
          const arc = Math.sin(a.t * 2.8 + a.seed);
          extraY = -Math.max(0, arc) * 14;
          rot = (flip ? 1 : -1) * Math.cos(a.t * 2.8 + a.seed) * 7;
        } else if (a.id === 'mantis' && (frame === 5 || frame === 6)) {
          x += (flip ? -1 : 1) * 4;
        }
      }
      a.spr.style.backgroundPosition = `${-Math.round(frame * a.w * a.scale)}px ${-Math.round(a.row * a.scale)}px`;
      a.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y + extraY)}px)${rot ? ` rotate(${rot.toFixed(1)}deg)` : ''}${flip ? ' scaleX(-1)' : ''}`;
      if (!a.persistent) {
        const fade = p < 0.1 ? p / 0.1 : p > 0.88 ? (1 - p) / 0.12 : 1;
        a.el.style.opacity = String(Math.max(0, Math.min(1, fade)));
      }
    }
    if (eggActors.length) eggRaf = requestAnimationFrame(stepEggs);
    else eggRaf = 0;
  }

  function summonEgg(id, opts = {}) {
    const egg = EGG_BY_ID[id];
    if (!egg) return null;
    ensureStyles();
    if (!eggStage) {
      eggStage = document.createElement('div');
      eggStage.id = 'tm-egg-stage';
      document.body.appendChild(eggStage);
    }
    const [row, w, h, frames] = EGG_SHEET.rows[id];
    const small = innerWidth <= 800;
    const scale = id === 'captain' ? (small ? 1.5 : 2.0) : (id === 'shrimp' ? (small ? 1.45 : 1.9) : (small ? 1.55 : 2.1));
    const sw = Math.round(w * scale);
    const sh = Math.round(h * scale);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tm-egg-actor';
    btn.dataset.egg = id;
    if (opts.elementId) btn.id = opts.elementId;
    btn.setAttribute('aria-label', egg.label);
    btn.style.width = sw + 'px';
    btn.style.height = sh + 'px';

    const spr = document.createElement('span');
    spr.className = 'espr';
    spr.style.width = sw + 'px';
    spr.style.height = sh + 'px';
    spr.style.backgroundImage = `url(${EGG_SHEET.sheet})`;
    spr.style.backgroundSize = `${Math.round(EGG_SHEET.size[0] * scale)}px ${Math.round(EGG_SHEET.size[1] * scale)}px`;
    spr.style.backgroundPosition = `0px ${-Math.round(row * scale)}px`;
    btn.appendChild(spr);

    const triggerShiny = () => {
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      playShinySound();
      spawnShinyBurst(cx, cy);
      if (!isCalm()) {
        if (id === 'mantis') {
          [0, 110].forEach((delay) => {
            setTimeout(() => {
              const swEl = document.createElement('span');
              swEl.className = 'tm-egg-shockwave';
              swEl.style.setProperty('--tx', Math.round(cx + (actor.dir >= 0 ? sw * 0.44 : -sw * 0.44)) + 'px');
              swEl.style.setProperty('--ty', Math.round(cy) + 'px');
              document.body.appendChild(swEl);
              setTimeout(() => swEl.remove(), 580);
            }, delay);
          });
        } else if (id === 'dolphin') {
          for (let i = 0; i < 6; i++) {
            const sp = document.createElement('span');
            sp.className = 'tm-shiny-spark a';
            const a = -Math.PI * (0.15 + (i / 5) * 0.7);
            const dist = 24 + Math.random() * 22;
            sp.style.setProperty('--tx', Math.round(cx) + 'px');
            sp.style.setProperty('--ty', Math.round(cy + sh * 0.25) + 'px');
            sp.style.setProperty('--dx', Math.round(Math.cos(a) * dist) + 'px');
            sp.style.setProperty('--dy', Math.round(Math.sin(a) * dist) + 'px');
            document.body.appendChild(sp);
            setTimeout(() => sp.remove(), 760);
          }
        } else if (id === 'captain') {
          const ahoy = document.createElement('span');
          ahoy.textContent = 'Ahoy!';
          ahoy.style.cssText = `position:fixed;left:${Math.round(cx)}px;top:${Math.round(cy - sh * 0.55)}px;transform:translate(-50%,-50%);padding:3px 7px;border:1.5px solid #0b1220;border-radius:9px;background:#fffef2;color:#0b1220;font:800 11px/1 "Segoe UI",system-ui,sans-serif;pointer-events:none;z-index:55;opacity:1;transition:transform .85s ease-out,opacity .85s ease-out`;
          document.body.appendChild(ahoy);
          requestAnimationFrame(() => { ahoy.style.transform = 'translate(-50%,-150%)'; ahoy.style.opacity = '0'; });
          setTimeout(() => ahoy.remove(), 900);
          const bx = cx + (actor.dir >= 0 ? sw * 0.38 : -sw * 0.38);
          for (let i = 0; i < 6; i++) {
            const sp = document.createElement('span');
            sp.className = 'tm-shiny-spark' + (i % 2 ? ' g' : '');
            const a = (actor.dir >= 0 ? -0.9 : -2.2) + (Math.random() - 0.5) * 0.7;
            const dist = 28 + Math.random() * 26;
            sp.style.setProperty('--tx', Math.round(bx) + 'px');
            sp.style.setProperty('--ty', Math.round(cy - sh * 0.1) + 'px');
            sp.style.setProperty('--dx', Math.round(Math.cos(a) * dist) + 'px');
            sp.style.setProperty('--dy', Math.round(Math.sin(a) * dist) + 'px');
            document.body.appendChild(sp);
            setTimeout(() => sp.remove(), 760);
          }
        }
      }
      btn.classList.remove('shiny');
      void btn.offsetWidth;
      btn.classList.add('shiny');
      clearTimeout(btn._shinyT);
      btn._shinyT = setTimeout(() => btn.classList.remove('shiny'), 920);
      if (opts.onClick) opts.onClick(btn);
    };
    btn.onclick = triggerShiny;

    const dir = Math.random() < 0.5 ? 1 : -1;
    let x0, x1, y0, dur;
    if (opts.persistent) {
      x0 = small ? innerWidth * 0.14 : innerWidth * 0.52;
      x1 = small ? Math.max(x0 + 40, innerWidth * 0.72 - sw) : Math.max(x0 + 80, innerWidth * 0.88 - sw);
      y0 = small ? innerHeight * 0.68 : innerHeight * 0.72;
      dur = small ? 18 : 24;
    } else {
      x0 = dir > 0 ? -sw - 14 : innerWidth + 14;
      x1 = dir > 0 ? innerWidth + 14 : -sw - 14;
      y0 = innerHeight * (0.24 + Math.random() * 0.44);
      dur = small ? 8.5 : 11.5;
    }

    eggStage.appendChild(btn);
    const actor = { id, el: btn, spr, row, w, h, frames, scale, x0, x1, y0, dir, t: 0, dur, seed: Math.random() * 6.28, persistent: !!opts.persistent };
    eggActors.push(actor);
    if (opts.shinyOnSpawn) {
      setTimeout(() => {
        if (!btn.isConnected) return;
        btn.classList.add('shiny');
      }, 120);
    }
    if (!eggRaf) {
      eggLast = performance.now();
      eggRaf = requestAnimationFrame(stepEggs);
    }
    return actor;
  }

  function recordEggFound(id) {
    const data = readStore();
    if (!data.eggs || typeof data.eggs !== 'object') data.eggs = {};
    const isNew = !data.eggs[id];
    if (isNew) {
      data.eggs[id] = Date.now();
      writeStore(data);
    }
    return isNew;
  }

  function unlockEgg(id, opts = {}) {
    if (!EGG_BY_ID[id]) return false;
    const preview = !!opts.preview || previewOnly;
    const isNew = preview ? true : recordEggFound(id);
    const foundEggs = getFoundEggIds();
    if (!foundEggs.includes(id)) foundEggs.push(id);
    playShinySound();
    if (opts.x != null && opts.y != null) spawnShinyBurst(opts.x, opts.y);
    if (isNew || opts.cinematic || preview) {
      const revealMs = playUnlockCinematic(id, foundEggs.length, isNew, { isEgg: true });
      playUnlockSound((revealMs || 850) / 1000);
    }
    if (UI_STYLE === 'badge' || forceAll) syncBadge();
    return true;
  }

  function playUnlockCinematic(name, count, isNew, cineOpts = {}) {
    const isEgg = !!cineOpts.isEgg;
    const item = isEgg ? EGG_BY_ID[name] : BY_ID[name];
    if (!item) return;
    ensureStyles();
    clearCine();

    const calm = isCalm();
    const revealMs = calm ? 520 : 850;
    const el = document.createElement('div');
    el.id = 'tm-unlock-cine';
    if (calm) el.className = 'calm';
    el.setAttribute('aria-hidden', 'true');

    const sheet = isEgg ? EGG_SHEET : window.FRIEND_SHEET;
    let sprHtml = '';
    let animCfg = null;
    if (sheet && sheet.rows && sheet.rows[name]) {
      const [row, w, h, frames] = sheet.rows[name];
      const small = innerWidth <= 800;
      const scale = Math.max(2, Math.floor(Math.min((small ? 116 : 156) / w, (small ? 86 : 110) / h)));
      sprHtml = `<span class="spr" style="width:${w * scale}px;height:${h * scale}px;background-image:url(${sheet.sheet});background-size:${sheet.size[0] * scale}px ${sheet.size[1] * scale}px;background-position:0px ${-row * scale}px"></span>`;
      if (frames > 1 && !calm) {
        animCfg = { row, w, scale, frames };
      }
    }

    let sparksHtml = '';
    if (!calm) {
      const n = 16;
      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / n + (i % 2 ? 0.11 : -0.08);
        const dist = (innerWidth <= 800 ? 82 : 118) + (i % 3) * 30;
        const sx = Math.round(Math.cos(ang) * dist);
        const sy = Math.round(Math.sin(ang) * dist);
        const delay = ((i % 4) * 0.04).toFixed(3);
        sparksHtml += `<i class="${i % 4 === 0 ? 'a' : ''}" style="--sx:${sx}px;--sy:${sy}px;--d:${delay}s"></i>`;
      }
    }

    el.innerHTML =
      `<div class="vig"></div>` +
      `<div class="flash"></div>` +
      `<div class="stage">` +
      `<div class="charge"></div>` +
      `<div class="rays"></div>` +
      `<div class="ring"></div>` +
      `<div class="ring r2"></div>` +
      `<div class="sparks">${sparksHtml}</div>` +
      `<div class="hero">${sprHtml}</div>` +
      `<div class="meta">` +
      `<span class="kicker">Unlocking...</span>` +
      `<span class="title">???</span>` +
      `<span class="rule"></span>` +
      `</div></div>`;

    document.body.appendChild(el);
    cineEl = el;
    void el.offsetWidth;
    el.classList.add('on');

    // Animate sprite frames continuously through both silhouette buildup and full-color reveal
    if (animCfg) {
      const sprEl = el.querySelector('.hero .spr');
      let frame = 0;
      cineAnimId = setInterval(() => {
        if (!sprEl || !sprEl.isConnected) return;
        frame = (frame + 1) % animCfg.frames;
        sprEl.style.backgroundPosition = `${-frame * animCfg.w * animCfg.scale}px ${-animCfg.row * animCfg.scale}px`;
      }, 115);
    }

    // Phase 2: Flash & snap from animated silhouette to animated full color
    cineTimers.push(setTimeout(() => {
      if (cineEl !== el) return;
      el.classList.add('revealed');
      const kicker = el.querySelector('.kicker');
      const title = el.querySelector('.title');
      const totalDen = isEgg ? EGGS.length : ALL.length;
      const prefix = isEgg ? (isNew ? 'New easter egg' : 'Easter egg') : (isNew ? 'New friend' : 'Friend found');
      if (kicker) kicker.innerHTML = `${prefix} &middot; ${count} / ${totalDen}`;
      if (title) title.textContent = item.label;
      if (badgeEl) {
        badgeEl.classList.remove('pulse');
        void badgeEl.offsetWidth;
        badgeEl.classList.add('pulse');
      }
    }, revealMs));

    cineTimers.push(setTimeout(() => {
      if (cineEl === el) el.classList.add('out');
    }, revealMs + (calm ? 1450 : 1750)));

    cineTimers.push(setTimeout(() => {
      if (cineEl === el) clearCine();
    }, revealMs + (calm ? 1900 : 2250)));

    return revealMs;
  }

  function recordFound(name) {
    const data = readStore();
    const isNew = !data.found[name];
    if (isNew) {
      data.found[name] = Date.now();
      writeStore(data);
    }
    return isNew;
  }

  function unlock(name, opts = {}) {
    if (!BY_ID[name]) return false;
    const preview = !!opts.preview || previewOnly;
    const isNew = preview ? true : recordFound(name);
    const found = getFoundIds();
    if (!found.includes(name)) found.push(name);
    const revealMs = playUnlockCinematic(name, found.length, isNew);
    playUnlockSound((revealMs || 850) / 1000);
    setTimeout(() => summonCreature(name), (revealMs || 850) + 180);
    if (UI_STYLE === 'badge' || forceAll) syncBadge();
    if (!preview && getFoundIds().length >= ALL.length && !getFoundEggIds().includes('mantis')) {
      setTimeout(() => {
        if (!getFoundEggIds().includes('mantis')) {
          unlockEgg('mantis', { cinematic: true });
          setTimeout(() => summonEgg('mantis', { shinyOnSpawn: true }), 1050);
        }
      }, (revealMs || 850) + 2300);
    }
    return true;
  }

  function hit(counterKey, target, name, opts = {}) {
    const persist = !!opts.persist;
    let count;
    if (persist) {
      const data = readStore();
      count = (data.counts[counterKey] || 0) + 1;
      data.counts[counterKey] = count;
      writeStore(data);
    } else {
      count = (sessionCounts[counterKey] || 0) + 1;
      sessionCounts[counterKey] = count;
    }
    if (count >= target) {
      if (!persist) sessionCounts[counterKey] = 0;
      if (count === target || opts.repeatable) {
        unlock(name, opts);
      }
      return { count, unlocked: true };
    }
    return { count, unlocked: false };
  }

  function resetCounter(counterKey) {
    sessionCounts[counterKey] = 0;
  }

  function isInteractiveTarget(el) {
    return !!(el && el.closest && el.closest('a,button,input,select,textarea,summary,dialog,header,#gauge,#controls,#tm-secret-badge,#tm-secret-drawer'));
  }

  // ---- Built-in passive listeners for the 8 site secrets ----
  function wireSiteTriggers() {
    // 1. Crab: pop the 3D pineapple 10 times in a row (index.html)
    window.addEventListener('pineapplepop', () => {
      hit('pineapple_pop', 10, 'crab', { persist: false, repeatable: true });
    });

    // 2. Orca: click/tap the golden fish on the Nemotron whale 25 times (index.html, saved across visits)
    window.addEventListener('whalefishclick', () => {
      hit('whale_fish', 25, 'orca', { persist: true });
    });

    // 3. Mercat: click/tap the sun 10 times at #surface (index.html)
    const surface = document.getElementById('surface');
    if (surface && document.getElementById('world')) {
      document.addEventListener('pointerdown', (e) => {
        if (isInteractiveTarget(e.target)) return;
        const r = surface.getBoundingClientRect();
        if (!(r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3)) return;
        const small = innerWidth <= 800;
        const frameH = small ? Math.max(778, innerHeight) : innerHeight;
        const topY = frameH * (small ? 0.794 : 0.621);
        const sunX = innerWidth * (small ? 0.198 : 0.55);
        const sunY = topY - frameH * (small ? 0.018 : 0.031);
        const hitR = Math.max(54, frameH * (small ? 0.068 : 0.078));
        if (Math.hypot(e.clientX - sunX, e.clientY - sunY) <= hitR) {
          spawnTapCue(sunX, sunY, 'sun');
          hit('sun_tap', 10, 'mercat', { persist: false, repeatable: true });
        }
      }, { passive: true });
    }

    // 4. Shark: complete all 3 rounds of "You vs. the model" picking the wrong answer every time (index.html)
    window.addEventListener('chainpuzzlewin', (e) => {
      const d = e && e.detail;
      if (!d || d.wrongs < (d.total || 3)) return;
      const dlg = document.getElementById('game');
      if (dlg && dlg.open) {
        dlg.addEventListener('close', () => {
          setTimeout(() => unlock('shark'), 180);
        }, { once: true });
      } else {
        unlock('shark');
      }
    });

    // 5. Puffer: drag/tilt the 3D Philadelphia crime map 8 times (mouse or touch, or 12 arrow-key tilts)
    const grip = document.getElementById('cityGrip');
    if (grip) {
      let dragStart = null;
      let maxDist = 0;
      const endDrag = () => {
        if (!dragStart) return;
        const dist = maxDist;
        dragStart = null;
        maxDist = 0;
        if (dist >= 24) hit('city_tilt', 8, 'puffer', { persist: false, repeatable: true });
      };
      grip.addEventListener('pointerdown', (e) => {
        dragStart = [e.clientX, e.clientY];
        maxDist = 0;
      }, { passive: true });
      grip.addEventListener('pointermove', (e) => {
        if (!dragStart) return;
        const d = Math.hypot(e.clientX - dragStart[0], e.clientY - dragStart[1]);
        if (d > maxDist) maxDist = d;
      }, { passive: true });
      grip.addEventListener('pointerup', endDrag, { passive: true });
      grip.addEventListener('pointercancel', endDrag, { passive: true });
      grip.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          hit('city_tilt', 12, 'puffer', { persist: false, repeatable: true });
        }
      });
    }

    // 6. Turtle: click every project Slides button (index.html, saved across visits)
    if (surface) {
      const slideLinks = [...document.querySelectorAll('main a')].filter((a) => a.querySelector('use[href="#i-slides"]'));
      if (slideLinks.length) {
        const slideKeys = slideLinks.map((a) => a.getAttribute('href') || a.getAttribute('aria-label') || a.textContent.trim());
        const markSlide = (key) => {
          const data = readStore();
          if (!data.slides || typeof data.slides !== 'object') data.slides = {};
          data.slides[key] = 1;
          if (!previewOnly) writeStore(data);
          if (slideKeys.every((k) => data.slides[k])) {
            const fireTurtle = () => unlock('turtle');
            setTimeout(() => {
              if (document.visibilityState === 'visible') {
                fireTurtle();
              } else {
                const onVis = () => {
                  if (document.visibilityState === 'visible') {
                    document.removeEventListener('visibilitychange', onVis);
                    setTimeout(fireTurtle, 140);
                  }
                };
                document.addEventListener('visibilitychange', onVis);
              }
            }, 220);
          }
        };
        slideLinks.forEach((a, idx) => {
          const key = slideKeys[idx];
          a.addEventListener('click', () => markSlide(key));
          a.addEventListener('auxclick', (e) => { if (e.button === 1) markSlide(key); });
        });
      }
    }

    // 7. Hamster: reach #astronaut on about.html and click/tap the 3D astronaut 10 times
    if (document.getElementById('astronaut')) {
      document.addEventListener('pointerdown', (e) => {
        if (isInteractiveTarget(e.target)) return;
        const astro = document.getElementById('astronaut');
        if (!astro) return;
        const r = astro.getBoundingClientRect();
        const active = document.documentElement.classList.contains('lift')
          ? astro.classList.contains('on')
          : (r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3);
        if (!active) return;
        const small = innerWidth <= 800;
        let cx, cy, size;
        if (small) {
          cx = innerWidth * 0.5;
          const hold = astro.querySelector('.hold');
          const top = hold ? hold.getBoundingClientRect().top : innerHeight * 0.44;
          const room = Math.max(108, top - 72);
          cy = document.documentElement.classList.contains('lift') ? (62 + room / 2) : (innerHeight * 0.22);
          size = Math.min(room / 2.1, innerWidth * 0.36);
        } else {
          cx = innerWidth * 0.714;
          cy = innerHeight * 0.485;
          size = Math.min(innerWidth * 0.176, innerHeight * 0.288);
        }
        const hitR = Math.max(60, size * 1.15);
        if (Math.hypot(e.clientX - cx, e.clientY - cy) <= hitR) {
          spawnTapCue(e.clientX, e.clientY, 'star');
          hit('astronaut_tap', 10, 'hamster', { persist: false, repeatable: true });
        }
      }, { passive: true });
    }

    // Typed friend names (hashed, works anywhere on the site; ignores inputs/dialogs)
    const NAME_HASHES = {
      'lo0cc4chjj': 'orca',
      '1u4xbklu5jz': 'turtle',
      'ms1318wfgl': 'hamster',
      'djlgi5sir7': 'puffer',
      '1gj6gg050yc': 'crab',
      'p1pvi4lya3': 'megalodon',
      's1y2pw1i23': 'mercat',
      '2148wl2mqun': 'shark',
      '1ftrmegx9jh': 'whaleshark'
    };
    const hashWord = (s) => {
      let a = 32282, b = 0x41c6ce57;
      for (const q of s) {
        const n = q.codePointAt(0);
        a = Math.imul(a ^ n, 2654435761);
        b = Math.imul(b ^ n, 1597334677);
      }
      a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
      b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
      return ((b & 2097151) * 4294967296 + (a >>> 0)).toString(36);
    };
    const cleanWord = (s) => String(s || '').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
    const matchWord = (raw) => NAME_HASHES[hashWord(cleanWord(raw))] || null;
    tryWordFn = (raw) => {
      const id = matchWord(raw);
      if (!id) return false;
      unlock(id);
      return true;
    };
    let typed = '', typedAt = 0;
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat || e.key.length !== 1) return;
      if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable],[role=application]')) return;
      if (document.querySelector('dialog[open],#overview:is([open],:target)')) return;
      if (e.timeStamp - typedAt > 8000) typed = '';
      typedAt = e.timeStamp;
      const ch = cleanWord(e.key);
      if (!ch) return;
      typed = (typed + ch).slice(-24);
      for (let len = Math.min(8, typed.length); len >= 4; len--) {
        const id = NAME_HASHES[hashWord(typed.slice(-len))];
        if (id) {
          typed = '';
          unlock(id);
          return;
        }
      }
    }, { passive: true });

    // 8. Megalodon: reach #next on underground.html and click/tap the Earth's glowing core 10 times
    if (document.getElementById('earth') && document.getElementById('next')) {
      bumpUnderground();
      document.addEventListener('pointerdown', (e) => {
        if (isInteractiveTarget(e.target)) return;
        const deep = document.getElementById('next');
        const r = deep.getBoundingClientRect();
        if (!(r.top < innerHeight * 0.85 && r.bottom > 0)) return;
        const small = innerWidth <= 800;
        const cx = innerWidth * (small ? 0.5 : 0.727);
        const cy = r.top + innerHeight * (small ? 0.42 : 0.5);
        const rx = Math.max(76, innerWidth * (small ? 0.38 : 0.22));
        const ry = Math.max(76, innerHeight * (small ? 0.24 : 0.32));
        const dx = (e.clientX - cx) / rx;
        const dy = (e.clientY - cy) / ry;
        if (dx * dx + dy * dy <= 1) {
          spawnTapCue(e.clientX, e.clientY, 'ember');
          hit('core_tap', 10, 'megalodon', { persist: false, repeatable: true });
        }
      }, { passive: true });
    }

    // ---- Rare Easter Eggs (Golden Shrimp 1/20, Pirate Captain 1/15, Golden Dolphin 1/100 or 100 visits) ----
    window.addEventListener('shrimpcaught', () => {
      const btn = document.getElementById('shrimp');
      const r = btn ? btn.getBoundingClientRect() : null;
      unlockEgg('shrimp', r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : {});
    });

    window.addEventListener('captaincaught', (e) => {
      const d = (e && e.detail) || {};
      unlockEgg('captain', { x: d.x, y: d.y });
    });

    // Golden Dolphin: 1 in 100 visits OR guaranteed at 100+ total site visits (or ?dolphin=1)
    const visits = bumpVisits();
    if (surface && document.getElementById('world')) {
      const dolphinHit = forceDolphin || visits >= 100 || Math.random() < 0.01;
      if (dolphinHit) {
        setTimeout(() => {
          summonEgg('dolphin', {
            persistent: true,
            elementId: 'dolphin',
            onClick: (btn) => {
              const r = btn.getBoundingClientRect();
              unlockEgg('dolphin', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
            }
          });
        }, 650);
      }
    }
  }


  // ---- Vertical Dive Log (High altitude on about.html, Deepest depth on index.html/underground.html, Total visits) ----
  const ALT_KEY = 'tm_max_alt_m_v1';
  const DEPTH_KEY = 'tm_max_depth_m_v1';

  function parseMeterText(txt) {
    if (!txt) return 0;
    const clean = String(txt).replace(/,/g, '').trim();
    const m = clean.match(/([0-9]+(?:\.[0-9]+)?)\s*(km|m)/i);
    if (!m) return 0;
    const val = parseFloat(m[1]) || 0;
    return m[2].toLowerCase() === 'km' ? val * 1000 : val;
  }

  function formatVertical(m) {
    if (!m || m <= 0) return '0 m';
    if (m < 1000) return `${Math.round(m).toLocaleString()} m`;
    const km = m / 1000;
    if (km >= 10) return `${Math.round(km).toLocaleString()} km`;
    return `${(Math.round(km * 10) / 10).toString().replace(/\.0$/, '')} km`;
  }

  function getDiveLog() {
    let maxAltM = 0, maxDepthM = 0, visits = 1;
    try {
      maxAltM = parseFloat(localStorage.getItem(ALT_KEY) || '0') || 0;
      maxDepthM = parseFloat(localStorage.getItem(DEPTH_KEY) || '0') || 0;
      visits = parseInt(localStorage.getItem(VISITS_KEY) || '1', 10) || 1;
    } catch {}
    return { maxAltM, maxDepthM, visits };
  }

  function updateDiveLogFromMeter() {
    const meter = document.querySelector('.depth');
    if (!meter) return 0;
    const m = parseMeterText(meter.textContent);
    const isAbout = /about/i.test(location.pathname);
    try {
      if (isAbout) {
        const cur = parseFloat(localStorage.getItem(ALT_KEY) || '0') || 0;
        if (m > cur) localStorage.setItem(ALT_KEY, String(Math.round(m)));
      } else {
        const cur = parseFloat(localStorage.getItem(DEPTH_KEY) || '0') || 0;
        if (m > cur) localStorage.setItem(DEPTH_KEY, String(Math.round(m)));
      }
    } catch {}
    return m;
  }

  // ---- Distinct short click sounds for each Friend ----
  function playFriendSound(name) {
    const ctx = getSfxCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + 0.005;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.13, t0);
      g.connect(ctx.destination);

      const tone = (type, f0, f1, start, dur, amp = 0.8) => {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t0 + start);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + start + dur);
        og.gain.setValueAtTime(0.0001, t0 + start);
        og.gain.linearRampToValueAtTime(amp, t0 + start + 0.012);
        og.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
        o.connect(og);
        og.connect(g);
        o.start(t0 + start);
        o.stop(t0 + start + dur + 0.02);
      };

      if (name === 'crab') {
        tone('triangle', 920, 620, 0, 0.045, 0.75);
        tone('triangle', 1180, 760, 0.065, 0.05, 0.8);
      } else if (name === 'orca') {
        tone('sine', 330, 590, 0, 0.12, 0.75);
        tone('sine', 590, 420, 0.11, 0.13, 0.65);
      } else if (name === 'mercat') {
        tone('triangle', 540, 820, 0, 0.09, 0.65);
        tone('sine', 820, 680, 0.085, 0.11, 0.6);
      } else if (name === 'shark') {
        tone('triangle', 175, 105, 0, 0.09, 0.85);
        tone('sine', 460, 760, 0.07, 0.09, 0.55);
      } else if (name === 'puffer') {
        tone('sine', 310, 880, 0, 0.13, 0.8);
      } else if (name === 'turtle') {
        tone('sine', 310, 295, 0, 0.1, 0.75);
        tone('sine', 465, 445, 0.06, 0.11, 0.6);
      } else if (name === 'hamster') {
        tone('sine', 1020, 1340, 0, 0.06, 0.6);
        tone('sine', 1120, 1480, 0.075, 0.07, 0.65);
      } else if (name === 'megalodon') {
        tone('triangle', 115, 68, 0, 0.15, 0.9);
        tone('sine', 380, 640, 0.08, 0.12, 0.55);
      } else if (name === 'whaleshark') {
        // Potara defuse pop + confused boing + delayed magnetic refusion chime
        tone('sine', 1240, 520, 0, 0.11, 0.85);
        tone('triangle', 680, 1480, 0.03, 0.12, 0.65);
        tone('sine', 340, 460, 0.42, 0.14, 0.5);
        tone('sine', 520, 410, 0.56, 0.14, 0.45);
        // Magnetic pull + refusion burst around 2.4s..3.05s
        tone('sine', 420, 980, 2.35, 0.65, 0.45);
        tone('triangle', 587, 1175, 2.98, 0.24, 0.75);
        tone('sine', 880, 1760, 3.02, 0.28, 0.65);
      } else {
        tone('sine', 480, 720, 0, 0.11, 0.7);
      }
    } catch {}
  }

  // ---- Abyssal Bioluminescent Trail (deep sections of index.html, scatters when creatures swim through) ----
  function wireBiolumTrail() {
    if (!document.getElementById('world') || /about|underground/i.test(location.pathname)) return;
    ensureStyles();
    const forceBiolum = params.get('biolum') === '1';
    const cv = document.createElement('canvas');
    cv.id = 'tm-biolum-canvas';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    const resize = () => {
      W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.style.display) return;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    cv.style.display = 'none';
    const wake = () => { if (cv.style.display) { cv.style.display = ''; resize(); } };
    const rest = () => { cv.style.display = 'none'; };
    addEventListener('resize', resize);

    const sparks = [];
    const MAX_SPARKS = 72;
    const COLORS = ['#5bf4dc', '#8efcf2', '#a8f9ff', '#ffd87a'];
    let raf = 0, lastT = 0, lastSpawn = 0, boxes = [], boxesAt = 0;

    const deepStrength = () => {
      if (forceBiolum) return 1;
      const meter = document.querySelector('.depth');
      const m = parseMeterText(meter ? meter.textContent : '');
      if (m >= 120) return Math.min(1, (m - 100) / 100);
      const maxS = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const ratio = scrollY / maxS;
      return ratio > 0.56 ? Math.min(1, (ratio - 0.56) / 0.24) : 0;
    };

    const getCreatureBoxes = () => {
      const list = [];
      if (window.FRIEND && Array.isArray(window.FRIEND.all)) {
        for (const f of window.FRIEND.all) {
          list.push({ cx: f.x + f.w * 0.5, cy: f.y + f.h * 0.5, r: Math.max(f.w, f.h) * 0.62 });
        }
      }
      for (const a of eggActors) {
        const r = a.el.getBoundingClientRect();
        if (r.width > 0) list.push({ cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5, r: Math.max(r.width, r.height) * 0.62 });
      }
      document.querySelectorAll('#sealife .sl, #shrimp').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.bottom > 0 && r.top < H) {
          list.push({ cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5, r: Math.max(r.width, r.height) * 0.55 });
        }
      });
      return list;
    };

    const tick = (now) => {
      raf = 0;
      if (document.hidden || isCalm()) {
        sparks.length = 0;
        rest();
        return;
      }
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      ctx.clearRect(0, 0, W, H);

      // The creatures take ten steps a second, so their places are looked up as often
      if (now - boxesAt > 95) { boxesAt = now; boxes = getCreatureBoxes(); }
      const creatures = boxes;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) { sparks.splice(i, 1); continue; }
        for (let j = 0; j < creatures.length; j++) {
          const c = creatures[j];
          const dx = s.x - c.cx;
          const dy = s.y - c.cy;
          const d2 = dx * dx + dy * dy;
          if (d2 < c.r * c.r && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const push = (1 - d / c.r) * 190 * dt;
            s.vx += (dx / d) * push;
            s.vy += (dy / d) * push;
            s.flare = Math.min(1, s.flare + 0.55);
          }
        }
        s.vx *= 0.94;
        s.vy = s.vy * 0.94 - 6 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.flare *= 0.9;

        const u = s.age / s.life;
        const alpha = (u < 0.18 ? u / 0.18 : 1 - (u - 0.18) / 0.82) * s.alpha * (0.75 + 0.25 * Math.sin(s.age * 11 + s.seed));
        const rad = s.r * (1 + s.flare * 0.75);
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha + s.flare * 0.35));
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (sparks.length) raf = requestAnimationFrame(tick);
      else rest();
    };

    addEventListener('pointermove', (e) => {
      if (isCalm()) return;
      const strength = deepStrength();
      if (strength <= 0.05) return;
      const now = performance.now();
      if (now - lastSpawn < 26) return;
      lastSpawn = now;
      const count = Math.random() < 0.45 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX_SPARKS) sparks.shift();
        sparks.push({
          x: e.clientX + (Math.random() - 0.5) * 10,
          y: e.clientY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 18,
          vy: -6 - Math.random() * 14,
          r: 1.2 + Math.random() * 1.5,
          alpha: (0.42 + Math.random() * 0.36) * strength,
          color: COLORS[Math.random() < 0.14 ? 3 : Math.floor(Math.random() * 3)],
          age: 0,
          life: 0.58 + Math.random() * 0.42,
          seed: Math.random() * 6.28,
          flare: 0
        });
      }
      if (!raf) { wake(); lastT = now; raf = requestAnimationFrame(tick); }
    }, { passive: true });
  }

  // ---- Shipwreck Lantern Music Box (traditional 19th-c. D-Dorian sea shanty "Drunken Sailor" on a warm brass-comb music box) ----
  const SHANTY_MELODY = [
    // [midiNote (0 = rest), eighthNotes]
    [69, 2], [69, 1], [69, 1], [69, 2], [69, 1], [69, 1],
    [69, 2], [62, 2], [65, 2], [69, 2],
    [67, 2], [67, 1], [67, 1], [67, 2], [67, 1], [67, 1],
    [67, 2], [60, 2], [64, 2], [67, 2],
    [69, 2], [69, 1], [69, 1], [69, 2], [69, 1], [69, 1],
    [69, 2], [71, 2], [72, 2], [74, 2],
    [72, 2], [69, 2], [67, 2], [64, 2],
    [62, 4], [62, 4]
  ];
  let musicBoxOn = false;
  let musicTimer = 0;
  let musicStep = 0;
  let musicNoteTimer = 0;
  let musicMaster = null;

  function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function spawnLanternNote() {
    if (isCalm()) return;
    const lamp = document.querySelector('#wreck i');
    if (!lamp) return;
    const r = lamp.getBoundingClientRect();
    if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) return;
    const n = document.createElement('span');
    n.className = 'tm-music-note';
    n.textContent = Math.random() < 0.5 ? '♪' : '♫';
    n.style.setProperty('--tx', Math.round(r.left + r.width * 0.5 + (Math.random() - 0.5) * 14) + 'px');
    n.style.setProperty('--ty', Math.round(r.top + 4) + 'px');
    n.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 26) + 'px');
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 1700);
  }

  function stopMusicBox() {
    musicBoxOn = false;
    clearTimeout(musicTimer);
    clearInterval(musicNoteTimer);
    musicTimer = 0;
    musicNoteTimer = 0;
    if (musicMaster && sfxCtx) {
      try {
        const now = sfxCtx.currentTime;
        musicMaster.gain.cancelScheduledValues(now);
        musicMaster.gain.setTargetAtTime(0.0001, now, 0.08);
      } catch {}
    }
  }

  function playMusicBoxNote(midi, durSec, isDownbeat) {
    const ctx = getSfxCtx();
    if (!ctx || !musicMaster) return;
    try {
      const now = ctx.currentTime + 0.01;
      const hz = midiHz(midi);
      // Warm brass-comb music box tone: sine fundamental + delicate 2nd & 3rd bell partials
      const partials = [[1, 0.72, 0.65], [2, 0.22, 0.34], [3, 0.07, 0.18]];
      for (const [mult, amp, dec] of partials) {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(hz * mult * (mult > 1 ? 1.001 : 1), now);
        og.gain.setValueAtTime(0.0001, now);
        og.gain.linearRampToValueAtTime(amp, now + 0.006);
        og.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.28, durSec * 1.45 * dec));
        o.connect(og);
        og.connect(musicMaster);
        o.start(now);
        o.stop(now + Math.max(0.32, durSec * 1.5 * dec) + 0.04);
      }
      if (isDownbeat) {
        // Gentle music-box lower comb accompaniment note (D3 or C3)
        const bassMidi = (musicStep >= 10 && musicStep < 20) ? 48 : 50;
        const bo = ctx.createOscillator();
        const bg = ctx.createGain();
        bo.type = 'sine';
        bo.frequency.setValueAtTime(midiHz(bassMidi), now);
        bg.gain.setValueAtTime(0.0001, now);
        bg.gain.linearRampToValueAtTime(0.32, now + 0.01);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
        bo.connect(bg);
        bg.connect(musicMaster);
        bo.start(now);
        bo.stop(now + 0.8);
      }
    } catch {}
  }

  function toggleMusicBox() {
    if (musicBoxOn) { stopMusicBox(); return false; }
    const ctx = getSfxCtx();
    if (!ctx) return false;
    ensureStyles();
    if (!musicMaster) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2800;
      musicMaster = ctx.createGain();
      musicMaster.gain.value = 0.0001;
      musicMaster.connect(lp);
      lp.connect(ctx.destination);
    }
    const now = ctx.currentTime;
    musicMaster.gain.cancelScheduledValues(now);
    musicMaster.gain.setTargetAtTime(0.085, now, 0.06);
    musicBoxOn = true;
    musicStep = 0;
    const eighthMs = 265; // ~113 BPM gentle music-box lilt

    const next = () => {
      if (!musicBoxOn || document.hidden) { stopMusicBox(); return; }
      const lamp = document.querySelector('#wreck i');
      if (lamp) {
        const r = lamp.getBoundingClientRect();
        if (r.bottom < -120 || r.top > innerHeight + 120) { stopMusicBox(); return; }
      }
      const [midi, len] = SHANTY_MELODY[musicStep % SHANTY_MELODY.length];
      const durSec = (len * eighthMs) / 1000;
      if (midi > 0) playMusicBoxNote(midi, durSec, musicStep % 4 === 0);
      musicStep = (musicStep + 1) % SHANTY_MELODY.length;
      musicTimer = setTimeout(next, len * eighthMs);
    };
    next();
    spawnLanternNote();
    musicNoteTimer = setInterval(spawnLanternNote, 1100);
    return true;
  }

  function wireDiveLogAndExtras() {
    // Track Vertical Dive Log on all pages
    updateDiveLogFromMeter();
    const meter = document.querySelector('.depth');
    if (meter) {
      new MutationObserver(() => {
        updateDiveLogFromMeter();
      }).observe(meter, { childList: true, characterData: true, subtree: true });
      meter.style.cursor = 'pointer';
      meter.style.pointerEvents = 'auto';
      meter.addEventListener('click', (e) => {
        spawnTapCue(e.clientX, e.clientY, 'star');
        hit('depth_tap', 10, 'whaleshark', { persist: false, repeatable: true });
      });
    }

    // Play species-specific sound when clicking any Friend on screen
    window.addEventListener('friendclicked', (e) => {
      const name = e && e.detail && e.detail.name;
      if (name) playFriendSound(name);
    });

    // Toggle shipwreck lantern music box when clicking #wreck i
    window.addEventListener('captaincaught', () => {
      toggleMusicBox();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && musicBoxOn) stopMusicBox();
    });

    // Abyssal bioluminescent plankton trail
    wireBiolumTrail();
  }

  function boot() {
    wireSiteTriggers();
    wireDiveLogAndExtras();
    syncBadge();

    if (forceAll) {
      previewOnly = true;
      syncBadge();
      if (badgeEl) {
        setTimeout(() => { if (!drawerEl || drawerEl.hidden) badgeEl.click(); }, 450);
      }
    }
    if (BY_ID[forceSecret]) {
      previewOnly = true;
      setTimeout(() => unlock(forceSecret, { preview: true }), 550);
    }
    if (EGG_BY_ID[forceEgg]) {
      previewOnly = true;
      setTimeout(() => {
        unlockEgg(forceEgg, { preview: true });
        setTimeout(() => summonEgg(forceEgg, { shinyOnSpawn: true }), 1050);
      }, 550);
    } else if (!forceAll && !previewOnly && getFoundIds().length >= ALL.length && !getFoundEggIds().includes('mantis')) {
      setTimeout(() => {
        unlockEgg('mantis', { cinematic: true });
        setTimeout(() => summonEgg('mantis', { shinyOnSpawn: true }), 1050);
      }, 650);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.SiteSecrets = {
    ALL,
    unlock,
    hit,
    resetCounter,
    has,
    EGGS,
    list: getFoundIds,
    listEggs: getFoundEggIds,
    unlockEgg,
    summonEgg,
    playFriendSound,
    toggleMusicBox,
    getDiveLog,
    tryWord(w) { return tryWordFn(w); },
    reset() {
      try { localStorage.removeItem(STORE_KEY); } catch {}
      Object.keys(sessionCounts).forEach((k) => delete sessionCounts[k]);
      syncBadge();
    }
  };
})();
