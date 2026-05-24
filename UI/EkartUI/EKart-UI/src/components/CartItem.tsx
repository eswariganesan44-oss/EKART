export default function CartItem({item, onIncrement, onDecrement, onDelete}: any) {
    return (
        <div style={{border: '1px solid #ccc', padding: '10px', marginBottom: '10px'}}>
            <h2>{item.product.name}</h2>
            <p>Price: ₹ {item.product.price}</p>
            <p>Quantity: {item.quantity}</p>
            <button onClick={onIncrement}>+</button>
            <button onClick={onDecrement}>-</button>
            <button onClick={onDelete}>Remove</button>
        </div>
    );
}
