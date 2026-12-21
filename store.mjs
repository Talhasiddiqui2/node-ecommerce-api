import {randomUUID,createHash} from 'node:crypto';
export class ApiError extends Error{constructor(status,message){super(message);this.status=status}}
const seed=[{id:'p1',name:'Desk Lamp',priceCents:4900,stock:8},{id:'p2',name:'Canvas Tote',priceCents:1800,stock:12},{id:'p3',name:'Notebook',priceCents:950,stock:20}];
export function createStore(products=seed){
  const catalog=new Map(products.map(p=>[p.id,{...p}]));
  const carts=new Map(),orders=new Map(),requests=new Map();
  function getCart(id){const cart=carts.get(id);if(!cart)throw new ApiError(404,'Cart not found');return cart}
  function viewCart(id){let cart=getCart(id);let items=[...cart.items].map(([productId,quantity])=>{let p=catalog.get(productId);return {productId,name:p.name,quantity,unitPriceCents:p.priceCents,lineTotalCents:quantity*p.priceCents}});return {id,items,totalCents:items.reduce((s,i)=>s+i.lineTotalCents,0)}}
  return {
    products:()=>[...catalog.values()].map(p=>({...p})),
    createCart(){let id=randomUUID();carts.set(id,{items:new Map(),closed:false});return viewCart(id)},
    viewCart,
    setItem(id,productId,quantity){
      let cart=getCart(id);if(cart.closed)throw new ApiError(409,'Cart closed');
      let p=catalog.get(productId);if(!p)throw new ApiError(404,'Product not found');
      if(!Number.isSafeInteger(quantity)||quantity<0||quantity>100)throw new ApiError(422,'Invalid quantity');
      if(quantity>p.stock)throw new ApiError(409,'Insufficient stock');
      if(quantity===0)cart.items.delete(productId);else cart.items.set(productId,quantity);
      return viewCart(id);
    },
    checkout(id,key){
      if(typeof key!=='string'||!/^[A-Za-z0-9_-]{8,128}$/.test(key))throw new ApiError(400,'Valid idempotency key required');
      let hash=createHash('sha256').update(id).digest('hex');
      if(requests.has(key)){let prior=requests.get(key);if(prior.hash!==hash)throw new ApiError(409,'Idempotency key conflict');return {order:orders.get(prior.orderId),duplicate:true}}
      let cart=getCart(id);if(cart.closed||!cart.items.size)throw new ApiError(409,'Cart unavailable');
      for(let [pid,qty] of cart.items)if(catalog.get(pid).stock<qty)throw new ApiError(409,'Insufficient stock');
      let snapshot=viewCart(id);for(let [pid,qty] of cart.items)catalog.get(pid).stock-=qty;
      let order={id:randomUUID(),cartId:id,items:snapshot.items,totalCents:snapshot.totalCents,status:'created'};orders.set(order.id,order);cart.closed=true;requests.set(key,{hash,orderId:order.id});
      return {order,duplicate:false};
    },
    getOrder(id){const order=orders.get(id);if(!order)throw new ApiError(404,'Order not found');return structuredClone(order)}
  };
}
